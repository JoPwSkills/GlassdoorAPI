import { GlassDoorApiParams, ParsedJobQuery, ValidationError, ParseError, JobType } from './types';
import { LLMService } from './llm-service';

/**
 * Main parser function that orchestrates the parsing process
 * Converts natural language job queries into structured GlassDoorApiParams
 */
export async function parseJobQuery(query: string, llmService?: LLMService): Promise<GlassDoorApiParams> {
  // Input validation
  if (!query || typeof query !== 'string') {
    throw new ValidationError('Query must be a non-empty string', 'query');
  }

  const trimmedQuery = query.trim();
  if (trimmedQuery.length === 0) {
    throw new ValidationError('Query cannot be empty or whitespace only', 'query');
  }

  if (trimmedQuery.length > 1000) {
    throw new ValidationError('Query is too long (maximum 1000 characters)', 'query');
  }

  // Use provided LLM service or create default one
  let service = llmService;
  if (!service) {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      throw new ParseError('OpenAI API key not found. Please set OPENAI_API_KEY environment variable.');
    }
    service = new LLMService({ apiKey });
  }

  try {
    // Parse query using LLM service
    const parsedResult = await service.parseQuery(trimmedQuery);
    
    // Validate and transform to GlassDoorApiParams
    const validatedParams = validateAndTransformResult(parsedResult);
    
    return validatedParams;
  } catch (error) {
    if (error instanceof ValidationError || error instanceof ParseError) {
      throw error;
    }
    throw new ParseError(`Failed to parse job query: ${error instanceof Error ? error.message : 'Unknown error'}`, error instanceof Error ? error : undefined);
  }
}

/**
 * Validates the parsed result and transforms it to GlassDoorApiParams with proper defaults
 */
function validateAndTransformResult(parsed: ParsedJobQuery): GlassDoorApiParams {
  // Validate and clean searchTerms
  if (!Array.isArray(parsed.searchTerms)) {
    throw new ValidationError('searchTerms must be an array', 'searchTerms');
  }

  const searchTerms = parsed.searchTerms
    .filter(term => typeof term === 'string' && term.trim().length > 0)
    .map(term => term.trim());

  if (searchTerms.length === 0) {
    throw new ValidationError('At least one valid search term is required', 'searchTerms');
  }

  // Validate jobDescription
  if (!parsed.jobDescription || typeof parsed.jobDescription !== 'string') {
    throw new ValidationError('jobDescription must be a non-empty string', 'jobDescription');
  }

  const jobDescription = parsed.jobDescription.trim();
  if (jobDescription.length === 0) {
    throw new ValidationError('jobDescription cannot be empty', 'jobDescription');
  }

  // Validate and clean otherHardCriteria
  if (!Array.isArray(parsed.otherHardCriteria)) {
    throw new ValidationError('otherHardCriteria must be an array', 'otherHardCriteria');
  }

  const otherHardCriteria = parsed.otherHardCriteria
    .filter(criteria => typeof criteria === 'string' && criteria.trim().length > 0)
    .map(criteria => criteria.trim());

  // Validate targetJobQuantity and apply defaults
  let targetJobQuantity = parsed.targetJobQuantity;
  if (typeof targetJobQuantity !== 'number' || targetJobQuantity <= 0 || !Number.isInteger(targetJobQuantity)) {
    targetJobQuantity = 50; // Default value as per requirements
  }

  // Ensure reasonable bounds
  if (targetJobQuantity > 1000) {
    targetJobQuantity = 1000; // Cap at reasonable maximum
  }

  // Build the result object with required fields
  const result: GlassDoorApiParams = {
    searchTerms,
    jobDescription,
    otherHardCriteria,
    targetJobQuantity
  };

  // Add optional fields if present and valid
  if (parsed.salaryMin && typeof parsed.salaryMin === 'string') {
    const cleanSalaryMin = parsed.salaryMin.trim();
    if (cleanSalaryMin.length > 0) {
      result.salaryMin = cleanSalaryMin;
    }
  }

  if (parsed.salaryMax && typeof parsed.salaryMax === 'string') {
    const cleanSalaryMax = parsed.salaryMax.trim();
    if (cleanSalaryMax.length > 0) {
      result.salaryMax = cleanSalaryMax;
    }
  }

  // Validate and add jobTypes if present
  if (parsed.jobTypes && Array.isArray(parsed.jobTypes) && parsed.jobTypes.length > 0) {
    const validJobTypes: JobType[] = ['Full-time', 'Contract', 'Freelance', 'Permanent', 'Part-time'];
    const filteredJobTypes = parsed.jobTypes.filter(jobType => 
      typeof jobType === 'string' && validJobTypes.includes(jobType as JobType)
    ) as JobType[];

    if (filteredJobTypes.length > 0) {
      // Remove duplicates
      result.jobTypes = [...new Set(filteredJobTypes)];
    }
  }

  return result;
}