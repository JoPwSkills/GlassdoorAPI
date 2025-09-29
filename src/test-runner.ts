import { TestResult, TestCase, GlassDoorApiParams, JobType } from './types';
import { parseJobQuery } from './parser';

/**
 * Comprehensive test cases covering all query patterns and requirements
 */
export const TEST_CASES: TestCase[] = [
  // Basic queries - simple job searches with clear intent
  {
    input: "I'm looking for a software engineer job",
    description: "Basic software engineer search",
    expectedFields: {
      searchTerms: ["software engineer"],
      targetJobQuantity: 50
    }
  },
  {
    input: "Find me data scientist positions",
    description: "Basic data scientist search",
    expectedFields: {
      searchTerms: ["data scientist"],
      targetJobQuantity: 50
    }
  },
  {
    input: "Product manager roles",
    description: "Basic product manager search",
    expectedFields: {
      searchTerms: ["product manager"],
      targetJobQuantity: 50
    }
  },

  // Job type variations - all supported job types
  {
    input: "I want a full-time software developer position",
    description: "Full-time job type specification",
    expectedFields: {
      searchTerms: ["software developer"],
      jobTypes: ["Full-time"],
      targetJobQuantity: 50
    }
  },
  {
    input: "Looking for contract work as a frontend developer",
    description: "Contract job type specification",
    expectedFields: {
      searchTerms: ["frontend developer"],
      jobTypes: ["Contract"],
      targetJobQuantity: 50
    }
  },
  {
    input: "Freelance graphic design opportunities",
    description: "Freelance job type specification",
    expectedFields: {
      searchTerms: ["graphic design"],
      jobTypes: ["Freelance"],
      targetJobQuantity: 50
    }
  },
  {
    input: "Part-time marketing assistant roles",
    description: "Part-time job type specification",
    expectedFields: {
      searchTerms: ["marketing assistant"],
      jobTypes: ["Part-time"],
      targetJobQuantity: 50
    }
  },
  {
    input: "Permanent position as a DevOps engineer",
    description: "Permanent job type specification",
    expectedFields: {
      searchTerms: ["DevOps engineer"],
      jobTypes: ["Permanent"],
      targetJobQuantity: 50
    }
  },
  {
    input: "Full-time or contract backend developer jobs",
    description: "Multiple job types specification",
    expectedFields: {
      searchTerms: ["backend developer"],
      jobTypes: ["Full-time", "Contract"],
      targetJobQuantity: 50
    }
  },

  // Salary specifications - various salary formats and ranges
  {
    input: "Software engineer job paying at least $100,000",
    description: "Minimum salary specification",
    expectedFields: {
      searchTerms: ["software engineer"],
      salaryMin: "$100,000",
      targetJobQuantity: 50
    }
  },
  {
    input: "Data analyst position with salary up to $80k",
    description: "Maximum salary specification",
    expectedFields: {
      searchTerms: ["data analyst"],
      salaryMax: "$80,000",
      targetJobQuantity: 50
    }
  },
  {
    input: "Product manager role between $120,000 and $150,000",
    description: "Salary range specification",
    expectedFields: {
      searchTerms: ["product manager"],
      salaryMin: "$120,000",
      salaryMax: "$150,000",
      targetJobQuantity: 50
    }
  },
  {
    input: "UX designer job paying 90k to 110k annually",
    description: "Alternative salary format",
    expectedFields: {
      searchTerms: ["UX designer"],
      salaryMin: "$90,000",
      salaryMax: "$110,000",
      targetJobQuantity: 50
    }
  },

  // Industry/company specific criteria
  {
    input: "Software engineer at Google or Microsoft",
    description: "Specific company requirements",
    expectedFields: {
      searchTerms: ["software engineer"],
      otherHardCriteria: ["Google", "Microsoft"],
      targetJobQuantity: 50
    }
  },
  {
    input: "Marketing manager in the healthcare industry",
    description: "Industry-specific search",
    expectedFields: {
      searchTerms: ["marketing manager"],
      otherHardCriteria: ["healthcare industry"],
      targetJobQuantity: 50
    }
  },
  {
    input: "Data scientist role at a fintech startup",
    description: "Industry and company type criteria",
    expectedFields: {
      searchTerms: ["data scientist"],
      otherHardCriteria: ["fintech", "startup"],
      targetJobQuantity: 50
    }
  },
  {
    input: "Remote frontend developer position at tech companies",
    description: "Work arrangement and industry criteria",
    expectedFields: {
      searchTerms: ["frontend developer"],
      otherHardCriteria: ["remote", "tech companies"],
      targetJobQuantity: 50
    }
  },

  // Complex multi-criteria searches
  {
    input: "Full-time senior software engineer at FAANG companies with salary above $150k and remote work options",
    description: "Complex search with multiple criteria",
    expectedFields: {
      searchTerms: ["senior software engineer"],
      jobTypes: ["Full-time"],
      salaryMin: "$150,000",
      otherHardCriteria: ["FAANG companies", "remote work"],
      targetJobQuantity: 50
    }
  },
  {
    input: "Contract or freelance UI/UX designer for e-commerce companies, budget $80-120 per hour",
    description: "Complex freelance search with hourly rate",
    expectedFields: {
      searchTerms: ["UI/UX designer"],
      jobTypes: ["Contract", "Freelance"],
      salaryMin: "$80/hour",
      salaryMax: "$120/hour",
      otherHardCriteria: ["e-commerce companies"],
      targetJobQuantity: 50
    }
  },
  {
    input: "Part-time or full-time data analyst position in healthcare or pharmaceutical industry, preferably remote, salary range 60k-90k",
    description: "Multi-criteria search with preferences",
    expectedFields: {
      searchTerms: ["data analyst"],
      jobTypes: ["Part-time", "Full-time"],
      salaryMin: "$60,000",
      salaryMax: "$90,000",
      otherHardCriteria: ["healthcare", "pharmaceutical", "remote"],
      targetJobQuantity: 50
    }
  },

  // Edge cases - ambiguous, incomplete, or unusual queries
  {
    input: "job",
    description: "Minimal query with just 'job'",
    expectedFields: {
      searchTerms: ["job"],
      targetJobQuantity: 50
    }
  },
  {
    input: "I need work ASAP, anything in tech",
    description: "Urgent, vague query",
    expectedFields: {
      searchTerms: ["tech"],
      otherHardCriteria: ["urgent", "ASAP"],
      targetJobQuantity: 50
    }
  },
  {
    input: "Looking for a career change from teaching to software development",
    description: "Career transition query",
    expectedFields: {
      searchTerms: ["software development"],
      otherHardCriteria: ["career change", "from teaching"],
      targetJobQuantity: 50
    }
  },
  {
    input: "Entry level position for recent graduate with computer science degree",
    description: "Entry level with education background",
    expectedFields: {
      searchTerms: ["entry level"],
      otherHardCriteria: ["recent graduate", "computer science degree"],
      targetJobQuantity: 50
    }
  },
  {
    input: "Senior executive role, C-level position, 200k+ compensation package",
    description: "High-level executive search",
    expectedFields: {
      searchTerms: ["senior executive", "C-level"],
      salaryMin: "$200,000",
      targetJobQuantity: 50
    }
  },

  // Specific quantity requests
  {
    input: "Show me 25 software engineering jobs",
    description: "Specific quantity request",
    expectedFields: {
      searchTerms: ["software engineering"],
      targetJobQuantity: 25
    }
  },
  {
    input: "I want to see 100 data science positions",
    description: "Large quantity request",
    expectedFields: {
      searchTerms: ["data science"],
      targetJobQuantity: 100
    }
  },

  // Skills and technology specific
  {
    input: "Python developer with machine learning experience",
    description: "Technology and skill specific search",
    expectedFields: {
      searchTerms: ["Python developer"],
      otherHardCriteria: ["machine learning experience"],
      targetJobQuantity: 50
    }
  },
  {
    input: "React frontend developer with TypeScript and Node.js skills",
    description: "Multiple technology requirements",
    expectedFields: {
      searchTerms: ["React frontend developer"],
      otherHardCriteria: ["TypeScript", "Node.js"],
      targetJobQuantity: 50
    }
  },

  // Location-based criteria (treated as hard criteria)
  {
    input: "Software engineer jobs in San Francisco Bay Area",
    description: "Location-specific search",
    expectedFields: {
      searchTerms: ["software engineer"],
      otherHardCriteria: ["San Francisco Bay Area"],
      targetJobQuantity: 50
    }
  },
  {
    input: "Remote marketing manager position, US-based companies only",
    description: "Remote with location restrictions",
    expectedFields: {
      searchTerms: ["marketing manager"],
      otherHardCriteria: ["remote", "US-based companies"],
      targetJobQuantity: 50
    }
  }
];

/**
 * Get statistics about the test case coverage
 */
export function getTestCaseStats() {
  const stats = {
    total: TEST_CASES.length,
    byCategory: {
      basic: 0,
      jobTypes: 0,
      salary: 0,
      industryCompany: 0,
      complex: 0,
      edgeCases: 0,
      quantity: 0,
      skills: 0,
      location: 0
    }
  };

  TEST_CASES.forEach(testCase => {
    const desc = testCase.description.toLowerCase();
    
    if (desc.includes('basic')) stats.byCategory.basic++;
    if (desc.includes('job type') || desc.includes('full-time') || desc.includes('contract') || 
        desc.includes('freelance') || desc.includes('part-time') || desc.includes('permanent')) {
      stats.byCategory.jobTypes++;
    }
    if (desc.includes('salary') || desc.includes('compensation')) stats.byCategory.salary++;
    if (desc.includes('company') || desc.includes('industry')) stats.byCategory.industryCompany++;
    if (desc.includes('complex') || desc.includes('multi-criteria')) stats.byCategory.complex++;
    if (desc.includes('edge') || desc.includes('minimal') || desc.includes('vague') || 
        desc.includes('transition') || desc.includes('executive')) {
      stats.byCategory.edgeCases++;
    }
    if (desc.includes('quantity')) stats.byCategory.quantity++;
    if (desc.includes('technology') || desc.includes('skill')) stats.byCategory.skills++;
    if (desc.includes('location') || desc.includes('remote')) stats.byCategory.location++;
  });

  return stats;
}

/**
 * Test runner function that executes all test cases
 * This will be implemented in task 5
 */
export async function runAllTests(): Promise<TestResult[]> {
  throw new Error('runAllTests function not yet implemented - will be completed in task 5');
}