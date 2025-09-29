/**
 * Job types supported by the Glassdoor API
 */
export type JobType = 'Full-time' | 'Contract' | 'Freelance' | 'Permanent' | 'Part-time';

/**
 * Parameters for the Glassdoor API job search
 */
export interface GlassDoorApiParams {
  searchTerms: string[];
  jobDescription: string;
  otherHardCriteria: string[];
  targetJobQuantity: number;
  salaryMin?: string;
  salaryMax?: string;
  jobTypes?: JobType[];
}

/**
 * Intermediate parsed result from LLM before type validation
 */
export interface ParsedJobQuery {
  searchTerms: string[];
  jobDescription: string;
  otherHardCriteria: string[];
  targetJobQuantity: number;
  salaryMin?: string;
  salaryMax?: string;
  jobTypes?: JobType[];
}

/**
 * Interface for LLM service that handles query parsing
 */
export interface LLMService {
  parseQuery(query: string): Promise<ParsedJobQuery>;
}

/**
 * Test case structure for validation
 */
export interface TestCase {
  input: string;
  description: string;
  expectedFields?: Partial<GlassDoorApiParams>;
}

/**
 * Result of running a single test case
 */
export interface TestResult {
  testCase: TestCase;
  result: GlassDoorApiParams;
  passed: boolean;
  notes?: string;
}

/**
 * Configuration options for the OpenAI client
 */
export interface LLMConfig {
  apiKey: string;
  model?: string;
  temperature?: number;
  maxTokens?: number;
}

/**
 * Error types that can occur during parsing
 */
export class ParseError extends Error {
  constructor(message: string, public readonly originalError?: Error) {
    super(message);
    this.name = 'ParseError';
  }
}

export class ValidationError extends Error {
  constructor(message: string, public readonly field?: string) {
    super(message);
    this.name = 'ValidationError';
  }
}

export class LLMError extends Error {
  constructor(message: string, public readonly statusCode?: number) {
    super(message);
    this.name = 'LLMError';
  }
}