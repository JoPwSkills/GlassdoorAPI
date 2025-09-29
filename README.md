# Job Query Parser

A natural language job query parser that converts human-readable job search requests into structured parameters for the Glassdoor API using OpenAI's GPT models.

## Installation

```bash
npm install
```

Set your OpenAI API key in the `.env` file:
```bash
OPENAI_API_KEY=your_api_key_here
```

## Usage

```typescript
import { parseJobQuery } from 'job-query-parser';

const result = await parseJobQuery("I'm looking for a full-time software engineer position with a salary above $120k");
console.log(result);
```

Output format:
```typescript
{
  searchTerms: ["software engineer", "programming"],
  jobDescription: "Full-time software engineer position...",
  otherHardCriteria: ["startup", "remote"],
  targetJobQuantity: 50,
  salaryMin?: "$120,000",
  salaryMax?: "$150,000", 
  jobTypes?: ["Full-time", "Contract"]
}
```

## Testing

```bash
npm test                     # Run unit tests
node live-api-test.js        # Test with live OpenAI API
```

## Scripts

- `npm run build` - Compile TypeScript
- `npm test` - Run tests
- `npm run clean` - Clean build directory

## Requirements

- Node.js 16+
- OpenAI API key