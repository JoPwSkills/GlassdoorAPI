import { parseJobQuery } from '../parser';
import { LLMService } from '../llm-service';
import { GlassDoorApiParams, ParsedJobQuery, ValidationError, ParseError, JobType } from '../types';

// Mock LLM Service for testing
class MockLLMService extends LLMService {
  private mockResponse: ParsedJobQuery | Error;

  constructor(mockResponse: ParsedJobQuery | Error) {
    super({ apiKey: 'test-key' });
    this.mockResponse = mockResponse;
  }

  async parseQuery(query: string): Promise<ParsedJobQuery> {
    if (this.mockResponse instanceof Error) {
      throw this.mockResponse;
    }
    return this.mockResponse;
  }
}

describe('parseJobQuery', () => {
  describe('Input Validation', () => {
    it('should throw ValidationError for null query', async () => {
      await expect(parseJobQuery(null as any)).rejects.toThrow(ValidationError);
    });

    it('should throw ValidationError for undefined query', async () => {
      await expect(parseJobQuery(undefined as any)).rejects.toThrow(ValidationError);
    });

    it('should throw ValidationError for non-string query', async () => {
      await expect(parseJobQuery(123 as any)).rejects.toThrow(ValidationError);
    });

    it('should throw ValidationError for empty string', async () => {
      await expect(parseJobQuery('')).rejects.toThrow(ValidationError);
    });

    it('should throw ValidationError for whitespace-only string', async () => {
      await expect(parseJobQuery('   \n\t   ')).rejects.toThrow(ValidationError);
    });

    it('should throw ValidationError for query longer than 1000 characters', async () => {
      const longQuery = 'a'.repeat(1001);
      await expect(parseJobQuery(longQuery)).rejects.toThrow(ValidationError);
    });
  });

  describe('Successful Parsing', () => {
    it('should parse a basic job query with all required fields', async () => {
      const mockResponse: ParsedJobQuery = {
        searchTerms: ['software engineer', 'JavaScript', 'React'],
        jobDescription: 'Software engineer position with JavaScript and React experience',
        otherHardCriteria: ['remote work'],
        targetJobQuantity: 50
      };

      const mockService = new MockLLMService(mockResponse);
      const result = await parseJobQuery('Looking for a software engineer job with React', mockService);

      expect(result).toEqual({
        searchTerms: ['software engineer', 'JavaScript', 'React'],
        jobDescription: 'Software engineer position with JavaScript and React experience',
        otherHardCriteria: ['remote work'],
        targetJobQuantity: 50
      });
    });

    it('should parse query with all optional fields', async () => {
      const mockResponse: ParsedJobQuery = {
        searchTerms: ['senior developer', 'Python'],
        jobDescription: 'Senior Python developer position',
        otherHardCriteria: ['Google', 'healthcare'],
        targetJobQuantity: 25,
        salaryMin: '$100k',
        salaryMax: '$150k',
        jobTypes: ['Full-time', 'Contract']
      };

      const mockService = new MockLLMService(mockResponse);
      const result = await parseJobQuery('Senior Python developer at Google', mockService);

      expect(result).toEqual({
        searchTerms: ['senior developer', 'Python'],
        jobDescription: 'Senior Python developer position',
        otherHardCriteria: ['Google', 'healthcare'],
        targetJobQuantity: 25,
        salaryMin: '$100k',
        salaryMax: '$150k',
        jobTypes: ['Full-time', 'Contract']
      });
    });

    it('should handle empty otherHardCriteria array', async () => {
      const mockResponse: ParsedJobQuery = {
        searchTerms: ['data analyst'],
        jobDescription: 'Data analyst position',
        otherHardCriteria: [],
        targetJobQuantity: 30
      };

      const mockService = new MockLLMService(mockResponse);
      const result = await parseJobQuery('Data analyst job', mockService);

      expect(result.otherHardCriteria).toEqual([]);
    });

    it('should filter out empty strings from arrays', async () => {
      const mockResponse: ParsedJobQuery = {
        searchTerms: ['developer', '', '  ', 'JavaScript', ''],
        jobDescription: 'JavaScript developer position',
        otherHardCriteria: ['', 'startup', '  ', 'remote'],
        targetJobQuantity: 40
      };

      const mockService = new MockLLMService(mockResponse);
      const result = await parseJobQuery('JavaScript developer at startup', mockService);

      expect(result.searchTerms).toEqual(['developer', 'JavaScript']);
      expect(result.otherHardCriteria).toEqual(['startup', 'remote']);
    });

    it('should remove duplicate job types', async () => {
      const mockResponse: ParsedJobQuery = {
        searchTerms: ['engineer'],
        jobDescription: 'Engineering position',
        otherHardCriteria: [],
        targetJobQuantity: 50,
        jobTypes: ['Full-time', 'Contract', 'Full-time', 'Part-time', 'Contract']
      };

      const mockService = new MockLLMService(mockResponse);
      const result = await parseJobQuery('Engineering job', mockService);

      expect(result.jobTypes).toEqual(['Full-time', 'Contract', 'Part-time']);
    });

    it('should filter out invalid job types', async () => {
      const mockResponse: ParsedJobQuery = {
        searchTerms: ['developer'],
        jobDescription: 'Developer position',
        otherHardCriteria: [],
        targetJobQuantity: 50,
        jobTypes: ['Full-time', 'Invalid-Type', 'Contract', 'Another-Invalid'] as JobType[]
      };

      const mockService = new MockLLMService(mockResponse);
      const result = await parseJobQuery('Developer job', mockService);

      expect(result.jobTypes).toEqual(['Full-time', 'Contract']);
    });

    it('should trim whitespace from string fields', async () => {
      const mockResponse: ParsedJobQuery = {
        searchTerms: ['  developer  ', ' JavaScript '],
        jobDescription: '  JavaScript developer position  ',
        otherHardCriteria: ['  remote work  ', ' startup '],
        targetJobQuantity: 50,
        salaryMin: '  $80k  ',
        salaryMax: ' $120k '
      };

      const mockService = new MockLLMService(mockResponse);
      const result = await parseJobQuery('JavaScript developer', mockService);

      expect(result.searchTerms).toEqual(['developer', 'JavaScript']);
      expect(result.jobDescription).toBe('JavaScript developer position');
      expect(result.otherHardCriteria).toEqual(['remote work', 'startup']);
      expect(result.salaryMin).toBe('$80k');
      expect(result.salaryMax).toBe('$120k');
    });
  });

  describe('Default Value Assignment', () => {
    it('should use default targetJobQuantity when invalid', async () => {
      const mockResponse: ParsedJobQuery = {
        searchTerms: ['developer'],
        jobDescription: 'Developer position',
        otherHardCriteria: [],
        targetJobQuantity: -5 // Invalid
      };

      const mockService = new MockLLMService(mockResponse);
      const result = await parseJobQuery('Developer job', mockService);

      expect(result.targetJobQuantity).toBe(50);
    });

    it('should use default targetJobQuantity when not a number', async () => {
      const mockResponse: ParsedJobQuery = {
        searchTerms: ['developer'],
        jobDescription: 'Developer position',
        otherHardCriteria: [],
        targetJobQuantity: 'invalid' as any
      };

      const mockService = new MockLLMService(mockResponse);
      const result = await parseJobQuery('Developer job', mockService);

      expect(result.targetJobQuantity).toBe(50);
    });

    it('should cap targetJobQuantity at 1000', async () => {
      const mockResponse: ParsedJobQuery = {
        searchTerms: ['developer'],
        jobDescription: 'Developer position',
        otherHardCriteria: [],
        targetJobQuantity: 5000
      };

      const mockService = new MockLLMService(mockResponse);
      const result = await parseJobQuery('Developer job', mockService);

      expect(result.targetJobQuantity).toBe(1000);
    });

    it('should not include optional fields when empty or invalid', async () => {
      const mockResponse: ParsedJobQuery = {
        searchTerms: ['developer'],
        jobDescription: 'Developer position',
        otherHardCriteria: [],
        targetJobQuantity: 50,
        salaryMin: '  ',
        salaryMax: '',
        jobTypes: []
      };

      const mockService = new MockLLMService(mockResponse);
      const result = await parseJobQuery('Developer job', mockService);

      expect(result).not.toHaveProperty('salaryMin');
      expect(result).not.toHaveProperty('salaryMax');
      expect(result).not.toHaveProperty('jobTypes');
    });
  });

  describe('Validation Errors', () => {
    it('should throw ValidationError when searchTerms is not an array', async () => {
      const mockResponse: ParsedJobQuery = {
        searchTerms: 'not an array' as any,
        jobDescription: 'Developer position',
        otherHardCriteria: [],
        targetJobQuantity: 50
      };

      const mockService = new MockLLMService(mockResponse);
      await expect(parseJobQuery('Developer job', mockService)).rejects.toThrow(ValidationError);
    });

    it('should throw ValidationError when no valid search terms', async () => {
      const mockResponse: ParsedJobQuery = {
        searchTerms: ['', '  ', null, undefined] as any,
        jobDescription: 'Developer position',
        otherHardCriteria: [],
        targetJobQuantity: 50
      };

      const mockService = new MockLLMService(mockResponse);
      await expect(parseJobQuery('Developer job', mockService)).rejects.toThrow(ValidationError);
    });

    it('should throw ValidationError when jobDescription is empty', async () => {
      const mockResponse: ParsedJobQuery = {
        searchTerms: ['developer'],
        jobDescription: '  ',
        otherHardCriteria: [],
        targetJobQuantity: 50
      };

      const mockService = new MockLLMService(mockResponse);
      await expect(parseJobQuery('Developer job', mockService)).rejects.toThrow(ValidationError);
    });

    it('should throw ValidationError when otherHardCriteria is not an array', async () => {
      const mockResponse: ParsedJobQuery = {
        searchTerms: ['developer'],
        jobDescription: 'Developer position',
        otherHardCriteria: 'not an array' as any,
        targetJobQuantity: 50
      };

      const mockService = new MockLLMService(mockResponse);
      await expect(parseJobQuery('Developer job', mockService)).rejects.toThrow(ValidationError);
    });
  });

  describe('LLM Service Integration', () => {
    it('should handle LLM service errors and wrap them in ParseError', async () => {
      const mockError = new Error('LLM service failed');
      const mockService = new MockLLMService(mockError);

      await expect(parseJobQuery('Developer job', mockService)).rejects.toThrow(ParseError);
    });

    it('should preserve ValidationError and ParseError from LLM service', async () => {
      const mockError = new ValidationError('Invalid response from LLM');
      const mockService = new MockLLMService(mockError);

      await expect(parseJobQuery('Developer job', mockService)).rejects.toThrow(ValidationError);
    });

    it('should throw ParseError when OPENAI_API_KEY is not set and no service provided', async () => {
      const originalApiKey = process.env.OPENAI_API_KEY;
      delete process.env.OPENAI_API_KEY;

      try {
        await expect(parseJobQuery('Developer job')).rejects.toThrow(ParseError);
      } finally {
        if (originalApiKey) {
          process.env.OPENAI_API_KEY = originalApiKey;
        }
      }
    });
  });

  describe('Edge Cases', () => {
    it('should handle query with maximum allowed length', async () => {
      const maxQuery = 'a'.repeat(1000);
      const mockResponse: ParsedJobQuery = {
        searchTerms: ['developer'],
        jobDescription: 'Developer position',
        otherHardCriteria: [],
        targetJobQuantity: 50
      };

      const mockService = new MockLLMService(mockResponse);
      const result = await parseJobQuery(maxQuery, mockService);

      expect(result.searchTerms).toEqual(['developer']);
    });

    it('should handle query with special characters', async () => {
      const specialQuery = 'Looking for C++ developer with $100k+ salary @Google!';
      const mockResponse: ParsedJobQuery = {
        searchTerms: ['C++', 'developer'],
        jobDescription: 'C++ developer position',
        otherHardCriteria: ['Google'],
        targetJobQuantity: 50,
        salaryMin: '$100k'
      };

      const mockService = new MockLLMService(mockResponse);
      const result = await parseJobQuery(specialQuery, mockService);

      expect(result.searchTerms).toEqual(['C++', 'developer']);
      expect(result.salaryMin).toBe('$100k');
    });

    it('should handle minimum valid targetJobQuantity', async () => {
      const mockResponse: ParsedJobQuery = {
        searchTerms: ['developer'],
        jobDescription: 'Developer position',
        otherHardCriteria: [],
        targetJobQuantity: 1
      };

      const mockService = new MockLLMService(mockResponse);
      const result = await parseJobQuery('Developer job', mockService);

      expect(result.targetJobQuantity).toBe(1);
    });
  });
});