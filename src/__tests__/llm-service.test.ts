import { LLMService } from '../llm-service';
import { LLMConfig, ParseError, LLMError } from '../types';
import OpenAI from 'openai';

// Mock OpenAI
jest.mock('openai');
const MockedOpenAI = OpenAI as jest.MockedClass<typeof OpenAI>;

describe('LLMService', () => {
  let llmService: LLMService;
  let mockClient: jest.Mocked<OpenAI>;
  let mockChatCompletions: jest.Mocked<OpenAI.Chat.Completions>;

  const defaultConfig: LLMConfig = {
    apiKey: 'test-api-key',
    model: 'gpt-4',
    temperature: 0.1,
    maxTokens: 1000
  };

  beforeEach(() => {
    jest.clearAllMocks();
    
    mockChatCompletions = {
      create: jest.fn()
    } as any;

    mockClient = {
      chat: {
        completions: mockChatCompletions
      }
    } as any;

    MockedOpenAI.mockImplementation(() => mockClient);
    llmService = new LLMService(defaultConfig);
  });

  describe('constructor', () => {
    it('should initialize with default values when optional config is not provided', () => {
      const minimalConfig: LLMConfig = { apiKey: 'test-key' };
      const service = new LLMService(minimalConfig);
      expect(service).toBeInstanceOf(LLMService);
    });

    it('should initialize OpenAI client with provided API key', () => {
      expect(MockedOpenAI).toHaveBeenCalledWith({
        apiKey: 'test-api-key'
      });
    });
  });

  describe('parseQuery', () => {
    const validResponse = {
      choices: [{
        message: {
          content: JSON.stringify({
            searchTerms: ['software engineer', 'JavaScript', 'React'],
            jobDescription: 'Software engineer position with React and JavaScript experience',
            otherHardCriteria: ['startup environment'],
            targetJobQuantity: 50,
            salaryMin: '$80k',
            jobTypes: ['Full-time']
          })
        }
      }]
    };

    it('should successfully parse a valid job query', async () => {
      mockChatCompletions.create.mockResolvedValueOnce(validResponse as any);

      const result = await llmService.parseQuery('Looking for a software engineer job with React experience at a startup, full-time, $80k+');

      expect(result).toEqual({
        searchTerms: ['software engineer', 'JavaScript', 'React'],
        jobDescription: 'Software engineer position with React and JavaScript experience',
        otherHardCriteria: ['startup environment'],
        targetJobQuantity: 50,
        salaryMin: '$80k',
        jobTypes: ['Full-time']
      });
    });

    it('should handle queries without optional fields', async () => {
      const minimalResponse = {
        choices: [{
          message: {
            content: JSON.stringify({
              searchTerms: ['data analyst'],
              jobDescription: 'Data analyst position for analyzing business data',
              otherHardCriteria: [],
              targetJobQuantity: 50
            })
          }
        }]
      };

      mockChatCompletions.create.mockResolvedValueOnce(minimalResponse as any);

      const result = await llmService.parseQuery('data analyst job');

      expect(result).toEqual({
        searchTerms: ['data analyst'],
        jobDescription: 'Data analyst position for analyzing business data',
        otherHardCriteria: [],
        targetJobQuantity: 50
      });
      expect(result.salaryMin).toBeUndefined();
      expect(result.jobTypes).toBeUndefined();
    });

    it('should throw ParseError for empty query', async () => {
      await expect(llmService.parseQuery('')).rejects.toThrow(ParseError);
      await expect(llmService.parseQuery('   ')).rejects.toThrow(ParseError);
    });

    it('should throw ParseError for invalid JSON response', async () => {
      const invalidJsonResponse = {
        choices: [{
          message: {
            content: 'invalid json content'
          }
        }]
      };

      mockChatCompletions.create.mockResolvedValueOnce(invalidJsonResponse as any);

      await expect(llmService.parseQuery('test query')).rejects.toThrow(ParseError);
    });

    it('should throw LLMError when no response content is received', async () => {
      const emptyResponse = {
        choices: [{
          message: {
            content: null
          }
        }]
      };

      mockChatCompletions.create.mockResolvedValueOnce(emptyResponse as any);

      await expect(llmService.parseQuery('test query')).rejects.toThrow(LLMError);
    });

    it('should validate required fields and throw ParseError for missing searchTerms', async () => {
      const invalidResponse = {
        choices: [{
          message: {
            content: JSON.stringify({
              jobDescription: 'Test description',
              otherHardCriteria: [],
              targetJobQuantity: 50
            })
          }
        }]
      };

      mockChatCompletions.create.mockResolvedValueOnce(invalidResponse as any);

      await expect(llmService.parseQuery('test query')).rejects.toThrow(ParseError);
    });

    it('should validate required fields and throw ParseError for invalid searchTerms type', async () => {
      const invalidResponse = {
        choices: [{
          message: {
            content: JSON.stringify({
              searchTerms: 'not an array',
              jobDescription: 'Test description',
              otherHardCriteria: [],
              targetJobQuantity: 50
            })
          }
        }]
      };

      mockChatCompletions.create.mockResolvedValueOnce(invalidResponse as any);

      await expect(llmService.parseQuery('test query')).rejects.toThrow(ParseError);
    });

    it('should validate jobTypes and throw ParseError for invalid job type', async () => {
      const invalidJobTypeResponse = {
        choices: [{
          message: {
            content: JSON.stringify({
              searchTerms: ['engineer'],
              jobDescription: 'Test description',
              otherHardCriteria: [],
              targetJobQuantity: 50,
              jobTypes: ['Invalid-Type']
            })
          }
        }]
      };

      mockChatCompletions.create.mockResolvedValueOnce(invalidJobTypeResponse as any);

      await expect(llmService.parseQuery('test query')).rejects.toThrow(ParseError);
    });

    it('should accept all valid job types', async () => {
      const validJobTypesResponse = {
        choices: [{
          message: {
            content: JSON.stringify({
              searchTerms: ['engineer'],
              jobDescription: 'Test description',
              otherHardCriteria: [],
              targetJobQuantity: 50,
              jobTypes: ['Full-time', 'Contract', 'Freelance', 'Permanent', 'Part-time']
            })
          }
        }]
      };

      mockChatCompletions.create.mockResolvedValueOnce(validJobTypesResponse as any);

      const result = await llmService.parseQuery('test query');
      expect(result.jobTypes).toEqual(['Full-time', 'Contract', 'Freelance', 'Permanent', 'Part-time']);
    });

    it('should set default targetJobQuantity when invalid value provided', async () => {
      const invalidQuantityResponse = {
        choices: [{
          message: {
            content: JSON.stringify({
              searchTerms: ['engineer'],
              jobDescription: 'Test description',
              otherHardCriteria: [],
              targetJobQuantity: -5
            })
          }
        }]
      };

      mockChatCompletions.create.mockResolvedValueOnce(invalidQuantityResponse as any);

      const result = await llmService.parseQuery('test query');
      expect(result.targetJobQuantity).toBe(50);
    });

    it('should implement retry logic with exponential backoff', async () => {
      const error = new Error('API Error');
      mockChatCompletions.create
        .mockRejectedValueOnce(error)
        .mockRejectedValueOnce(error)
        .mockResolvedValueOnce(validResponse as any);

      const startTime = Date.now();
      const result = await llmService.parseQuery('test query');
      const endTime = Date.now();

      expect(mockChatCompletions.create).toHaveBeenCalledTimes(3);
      expect(result.searchTerms).toEqual(['software engineer', 'JavaScript', 'React']);
      
      // Should have some delay due to retries (at least 1000ms + 2000ms for exponential backoff)
      expect(endTime - startTime).toBeGreaterThan(2500);
    });

    it('should throw LLMError after max retries exceeded', async () => {
      const error = new Error('Persistent API Error');
      mockChatCompletions.create.mockRejectedValue(error);

      await expect(llmService.parseQuery('test query')).rejects.toThrow(LLMError);
      expect(mockChatCompletions.create).toHaveBeenCalledTimes(3); // Default max retries
    });

    it('should call OpenAI API with correct parameters', async () => {
      mockChatCompletions.create.mockResolvedValueOnce(validResponse as any);

      await llmService.parseQuery('test query');

      expect(mockChatCompletions.create).toHaveBeenCalledWith({
        model: 'gpt-4',
        messages: [
          {
            role: 'system',
            content: expect.stringContaining('You are a job search query parser')
          },
          {
            role: 'user',
            content: 'Please parse this job search query: "test query"'
          }
        ],
        temperature: 0.1,
        max_tokens: 1000,
        response_format: { type: 'json_object' }
      });
    });

    it('should trim whitespace from jobDescription', async () => {
      const responseWithWhitespace = {
        choices: [{
          message: {
            content: JSON.stringify({
              searchTerms: ['engineer'],
              jobDescription: '  Test description with whitespace  ',
              otherHardCriteria: [],
              targetJobQuantity: 50
            })
          }
        }]
      };

      mockChatCompletions.create.mockResolvedValueOnce(responseWithWhitespace as any);

      const result = await llmService.parseQuery('test query');
      expect(result.jobDescription).toBe('Test description with whitespace');
    });

    it('should validate salary fields are strings when provided', async () => {
      const invalidSalaryResponse = {
        choices: [{
          message: {
            content: JSON.stringify({
              searchTerms: ['engineer'],
              jobDescription: 'Test description',
              otherHardCriteria: [],
              targetJobQuantity: 50,
              salaryMin: 50000 // Should be string, not number
            })
          }
        }]
      };

      mockChatCompletions.create.mockResolvedValueOnce(invalidSalaryResponse as any);

      await expect(llmService.parseQuery('test query')).rejects.toThrow(ParseError);
    });
  });
});