import { parseJobQuery } from '../parser';
import { LLMService } from '../llm-service';
import { ParsedJobQuery } from '../types';

// Integration test with a mock that simulates realistic LLM responses
describe('parseJobQuery Integration', () => {
  class RealisticMockLLMService extends LLMService {
    constructor() {
      super({ apiKey: 'test-key' });
    }

    async parseQuery(query: string): Promise<ParsedJobQuery> {
      // Simulate realistic parsing based on common query patterns
      if (query.toLowerCase().includes('senior') && query.toLowerCase().includes('react')) {
        return {
          searchTerms: ['senior software engineer', 'React', 'JavaScript', 'frontend'],
          jobDescription: 'Senior software engineer position focusing on React development with strong JavaScript skills and experience building scalable web applications.',
          otherHardCriteria: query.toLowerCase().includes('google') ? ['Google'] : [],
          targetJobQuantity: 50,
          salaryMin: query.includes('$') ? '$120k' : undefined,
          jobTypes: query.toLowerCase().includes('full-time') ? ['Full-time'] : undefined
        };
      }

      if (query.toLowerCase().includes('data analyst')) {
        return {
          searchTerms: ['data analyst', 'SQL', 'Python', 'data analysis'],
          jobDescription: 'Data analyst position involving data analysis, reporting, and business intelligence with SQL and Python skills.',
          otherHardCriteria: query.toLowerCase().includes('remote') ? ['remote work'] : [],
          targetJobQuantity: 30,
          jobTypes: query.toLowerCase().includes('part-time') ? ['Part-time'] : ['Full-time']
        };
      }

      // Default response
      return {
        searchTerms: ['software developer', 'programming'],
        jobDescription: 'Software developer position with programming experience.',
        otherHardCriteria: [],
        targetJobQuantity: 50
      };
    }
  }

  it('should handle a complex senior React developer query', async () => {
    const mockService = new RealisticMockLLMService();
    const query = 'Looking for a senior React developer position at Google, full-time, $120k+';
    
    const result = await parseJobQuery(query, mockService);

    expect(result).toEqual({
      searchTerms: ['senior software engineer', 'React', 'JavaScript', 'frontend'],
      jobDescription: 'Senior software engineer position focusing on React development with strong JavaScript skills and experience building scalable web applications.',
      otherHardCriteria: ['Google'],
      targetJobQuantity: 50,
      salaryMin: '$120k',
      jobTypes: ['Full-time']
    });
  });

  it('should handle a part-time data analyst query with remote work', async () => {
    const mockService = new RealisticMockLLMService();
    const query = 'Part-time data analyst jobs, remote work preferred';
    
    const result = await parseJobQuery(query, mockService);

    expect(result).toEqual({
      searchTerms: ['data analyst', 'SQL', 'Python', 'data analysis'],
      jobDescription: 'Data analyst position involving data analysis, reporting, and business intelligence with SQL and Python skills.',
      otherHardCriteria: ['remote work'],
      targetJobQuantity: 30,
      jobTypes: ['Part-time']
    });
  });

  it('should handle a simple developer query', async () => {
    const mockService = new RealisticMockLLMService();
    const query = 'Software developer job';
    
    const result = await parseJobQuery(query, mockService);

    expect(result).toEqual({
      searchTerms: ['software developer', 'programming'],
      jobDescription: 'Software developer position with programming experience.',
      otherHardCriteria: [],
      targetJobQuantity: 50
    });
  });

  it('should validate that the result conforms to GlassDoorApiParams interface', async () => {
    const mockService = new RealisticMockLLMService();
    const query = 'Frontend developer with React experience';
    
    const result = await parseJobQuery(query, mockService);

    // Verify all required fields are present
    expect(result).toHaveProperty('searchTerms');
    expect(result).toHaveProperty('jobDescription');
    expect(result).toHaveProperty('otherHardCriteria');
    expect(result).toHaveProperty('targetJobQuantity');

    // Verify types
    expect(Array.isArray(result.searchTerms)).toBe(true);
    expect(typeof result.jobDescription).toBe('string');
    expect(Array.isArray(result.otherHardCriteria)).toBe(true);
    expect(typeof result.targetJobQuantity).toBe('number');

    // Verify optional fields are either undefined or correct type
    if (result.salaryMin !== undefined) {
      expect(typeof result.salaryMin).toBe('string');
    }
    if (result.salaryMax !== undefined) {
      expect(typeof result.salaryMax).toBe('string');
    }
    if (result.jobTypes !== undefined) {
      expect(Array.isArray(result.jobTypes)).toBe(true);
    }
  });
});