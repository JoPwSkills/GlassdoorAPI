import OpenAI from 'openai';
import { LLMService as ILLMService, ParsedJobQuery, LLMConfig, LLMError, ParseError, JobType } from './types';

/**
 * LLM Service implementation using OpenAI GPT for job query parsing
 */
export class LLMService implements ILLMService {
  private client: OpenAI;
  private model: string;
  private temperature: number;
  private maxTokens: number;
  private maxRetries: number = 3;
  private retryDelay: number = 1000; // 1 second base delay

  constructor(config: LLMConfig) {
    this.client = new OpenAI({
      apiKey: config.apiKey,
    });
    this.model = config.model || 'gpt-4';
    this.temperature = config.temperature || 0.1; // Low temperature for consistent structured output
    this.maxTokens = config.maxTokens || 1000;
  }

  /**
   * Parse a natural language job query into structured parameters
   */
  async parseQuery(query: string): Promise<ParsedJobQuery> {
    if (!query || query.trim().length === 0) {
      throw new ParseError('Query cannot be empty');
    }

    const prompt = this.buildStructuredPrompt(query);
    
    for (let attempt = 1; attempt <= this.maxRetries; attempt++) {
      try {
        const response = await this.client.chat.completions.create({
          model: this.model,
          messages: [
            {
              role: 'system',
              content: prompt.systemMessage
            },
            {
              role: 'user',
              content: prompt.userMessage
            }
          ],
          temperature: this.temperature,
          max_tokens: this.maxTokens,
          response_format: { type: 'json_object' }
        });

        const content = response.choices[0]?.message?.content;
        if (!content) {
          throw new LLMError('No response content received from OpenAI');
        }

        const parsedResult = this.parseAndValidateResponse(content);
        return parsedResult;

      } catch (error) {
        // Don't retry on validation errors - these are permanent failures
        if (error instanceof ParseError) {
          throw error;
        }

        if (attempt === this.maxRetries) {
          if (error instanceof LLMError) {
            throw error;
          }
          throw new LLMError(`Failed to parse query after ${this.maxRetries} attempts: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }

        // Wait before retrying with exponential backoff (only for API/network errors)
        await this.delay(this.retryDelay * Math.pow(2, attempt - 1));
      }
    }

    throw new LLMError('Unexpected error: retry loop completed without result');
  }

  /**
   * Build the structured prompt for job query parsing
   */
  private buildStructuredPrompt(query: string): { systemMessage: string; userMessage: string } {
    const systemMessage = `You are a job search query parser that converts natural language job search requests into structured parameters for the Glassdoor API.

Your task is to analyze the user's job search query and extract the following information in JSON format:

{
  "searchTerms": ["array", "of", "relevant", "job", "titles", "and", "skills"],
  "jobDescription": "detailed description that an LLM can use for filtering relevant jobs",
  "otherHardCriteria": ["array", "of", "specific", "employer", "or", "industry", "requirements"],
  "targetJobQuantity": 50,
  "salaryMin": "optional minimum salary as string",
  "salaryMax": "optional maximum salary as string", 
  "jobTypes": ["optional", "array", "of", "job", "types"]
}

Rules:
1. searchTerms should include job titles, skills, technologies, and relevant keywords
2. jobDescription should be a comprehensive 2-3 sentence description for filtering
3. otherHardCriteria should include specific company names, industries, locations, or other requirements
4. targetJobQuantity defaults to 50 unless specified otherwise
5. Salary values should be strings like "50000", "75k", "$60,000" - preserve the original format
6. jobTypes can only be: "Full-time", "Contract", "Freelance", "Permanent", "Part-time"
7. If information is not specified, omit optional fields (don't include null values)
8. Always respond with valid JSON only

Examples:

Query: "Looking for a senior software engineer position at Google with React experience, full-time, $120k+"
Response: {
  "searchTerms": ["senior software engineer", "React", "JavaScript", "frontend development"],
  "jobDescription": "Senior software engineer position focusing on React and frontend development with strong JavaScript skills and experience building scalable web applications.",
  "otherHardCriteria": ["Google"],
  "targetJobQuantity": 50,
  "salaryMin": "$120k",
  "jobTypes": ["Full-time"]
}

Query: "Part-time data analyst jobs in healthcare industry, remote work preferred"
Response: {
  "searchTerms": ["data analyst", "healthcare", "remote", "data analysis", "SQL"],
  "jobDescription": "Part-time data analyst position in the healthcare industry with remote work capabilities, involving data analysis, reporting, and healthcare data insights.",
  "otherHardCriteria": ["healthcare industry", "remote work"],
  "targetJobQuantity": 50,
  "jobTypes": ["Part-time"]
}`;

    const userMessage = `Please parse this job search query: "${query}"`;

    return { systemMessage, userMessage };
  }

  /**
   * Parse and validate the JSON response from OpenAI
   */
  private parseAndValidateResponse(content: string): ParsedJobQuery {
    let parsed: any;
    
    try {
      parsed = JSON.parse(content);
    } catch (error) {
      throw new ParseError(`Invalid JSON response from LLM: ${error instanceof Error ? error.message : 'Unknown parsing error'}`);
    }

    // Validate required fields
    if (!Array.isArray(parsed.searchTerms)) {
      throw new ParseError('searchTerms must be an array');
    }

    if (typeof parsed.jobDescription !== 'string' || parsed.jobDescription.trim().length === 0) {
      throw new ParseError('jobDescription must be a non-empty string');
    }

    if (parsed.otherHardCriteria !== undefined && !Array.isArray(parsed.otherHardCriteria)) {
      throw new ParseError('otherHardCriteria must be an array when provided');
    }
    
    // Ensure otherHardCriteria is always an array
    if (!parsed.otherHardCriteria) {
      parsed.otherHardCriteria = [];
    }

    if (typeof parsed.targetJobQuantity !== 'number' || parsed.targetJobQuantity <= 0) {
      parsed.targetJobQuantity = 50; // Default value
    }

    // Validate optional jobTypes if present
    if (parsed.jobTypes !== undefined) {
      if (!Array.isArray(parsed.jobTypes)) {
        throw new ParseError('jobTypes must be an array when provided');
      }
      
      const validJobTypes: JobType[] = ['Full-time', 'Contract', 'Freelance', 'Permanent', 'Part-time'];
      for (const jobType of parsed.jobTypes) {
        if (!validJobTypes.includes(jobType)) {
          throw new ParseError(`Invalid job type: ${jobType}. Must be one of: ${validJobTypes.join(', ')}`);
        }
      }
    }

    // Validate salary fields if present
    if (parsed.salaryMin !== undefined && typeof parsed.salaryMin !== 'string') {
      throw new ParseError('salaryMin must be a string when provided');
    }

    if (parsed.salaryMax !== undefined && typeof parsed.salaryMax !== 'string') {
      throw new ParseError('salaryMax must be a string when provided');
    }

    // Return validated result
    const result: ParsedJobQuery = {
      searchTerms: parsed.searchTerms,
      jobDescription: parsed.jobDescription.trim(),
      otherHardCriteria: parsed.otherHardCriteria,
      targetJobQuantity: parsed.targetJobQuantity
    };

    // Add optional fields if present
    if (parsed.salaryMin) result.salaryMin = parsed.salaryMin;
    if (parsed.salaryMax) result.salaryMax = parsed.salaryMax;
    if (parsed.jobTypes && parsed.jobTypes.length > 0) result.jobTypes = parsed.jobTypes;

    return result;
  }

  /**
   * Utility function for retry delays
   */
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}