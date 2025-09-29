/**
 * Comprehensive Live API Test Suite
 * Tests the Job Query Parser with real OpenAI API calls
 */

// Set the API key
process.env.OPENAI_API_KEY = "";

const { parseJobQuery } = require('./dist/parser');
const { LLMService } = require('./dist/llm-service');
const { TEST_CASES } = require('./dist/test-runner');

// Shared LLM service instance
const llmService = new LLMService({
    apiKey: process.env.OPENAI_API_KEY,
    model: 'gpt-4o-mini',
    temperature: 0.1
});


/**
 * Utility function to run a single test and display results
 */
async function runSingleTest(query, description, expectedFields = null, testNumber = null) {
    const testLabel = testNumber ? `Test ${testNumber}` : 'Test';
    console.log(`${testLabel}: ${description}`);
    if (query !== description) {
        console.log(`Query: "${query}"`);
    }
    console.log('Processing...');

    try {
        const result = await parseJobQuery(query, llmService);
        console.log('SUCCESS! Parsed result:');
        console.log(JSON.stringify(result, null, 2));

        // Compare with expected fields if provided
        if (expectedFields) {
            console.log('Expected fields check:');
            let allMatch = true;
            for (const [key, expectedValue] of Object.entries(expectedFields)) {
                const actualValue = result[key];
                if (JSON.stringify(actualValue) === JSON.stringify(expectedValue)) {
                    console.log(`  PASS ${key}: matches expected`);
                } else {
                    console.log(`  DIFF ${key}: expected ${JSON.stringify(expectedValue)}, got ${JSON.stringify(actualValue)}`);
                    allMatch = false;
                }
            }
            if (allMatch) {
                console.log('All expected fields match!');
            }
        }

        return { success: true, result };
    } catch (error) {
        console.log('ERROR:', error.message);
        if (error.originalError) {
            console.log('Original error:', error.originalError.message);
        }
        console.log('Error type:', error.constructor.name);
        return { success: false, error };
    }
}

/**
 * Test 1: Basic functionality with simple queries
 */
async function testBasicQueries() {
    console.log('BASIC QUERIES TEST\n');

    const basicQueries = [
        "I'm looking for a full-time software engineer job paying at least $120,000",
        "Find me contract frontend developer positions at tech companies",
        "Part-time data analyst role in healthcare industry, salary 60k-80k"
    ];

    const results = [];
    for (let i = 0; i < basicQueries.length; i++) {
        const result = await runSingleTest(basicQueries[i], basicQueries[i], null, i + 1);
        results.push(result);
        console.log('\n' + '='.repeat(60) + '\n');
    }

    return results;
}

/**
 * Test 2: Complex queries from test suite
 */
async function testComplexQueries() {
    console.log('COMPLEX QUERIES TEST\n');

    // Select interesting test cases from our comprehensive suite
    const selectedTests = [
        TEST_CASES.find(tc => tc.description.includes('Complex search with multiple criteria')),
        TEST_CASES.find(tc => tc.description.includes('Multiple job types specification')),
        TEST_CASES.find(tc => tc.description.includes('Salary range specification')),
        TEST_CASES.find(tc => tc.description.includes('Specific company requirements')),
        TEST_CASES.find(tc => tc.description.includes('Minimal query'))
    ].filter(Boolean);

    const results = [];
    for (let i = 0; i < selectedTests.length; i++) {
        const testCase = selectedTests[i];
        const result = await runSingleTest(
            testCase.input,
            testCase.description,
            testCase.expectedFields,
            i + 1
        );
        results.push(result);
        console.log('\n' + '='.repeat(80) + '\n');
    }

    return results;
}

/**
 * Test 3: Debug mode - raw LLM service testing
 */
async function testDebugMode(query) {
    console.log('DEBUG MODE TEST\n');
    console.log(`Debug Query: "${query}"`);
    console.log('Testing raw LLM service...');

    try {
        // Call the LLM service directly to see raw response
        const rawResult = await llmService.parseQuery(query);
        console.log('Raw LLM Service Result:');
        console.log(JSON.stringify(rawResult, null, 2));

        // Also test the full parser
        console.log('\nTesting full parser...');
        const fullResult = await parseJobQuery(query, llmService);
        console.log('Full Parser Result:');
        console.log(JSON.stringify(fullResult, null, 2));

        return { success: true, rawResult, fullResult };
    } catch (error) {
        console.log('ERROR:', error.message);
        console.log('Error type:', error.constructor.name);
        return { success: false, error };
    }
}

/**
 * Main test runner
 */
async function runAllTests() {
    console.log('JOB QUERY PARSER - LIVE API TEST SUITE');
    console.log('======================================\n');

    const startTime = Date.now();
    let totalTests = 0;
    let passedTests = 0;

    try {
        // Test 1: Basic queries
        console.log('Phase 1: Basic Queries');
        const basicResults = await testBasicQueries();
        totalTests += basicResults.length;
        passedTests += basicResults.filter(r => r.success).length;

        // Test 2: Complex queries
        console.log('Phase 2: Complex Queries');
        const complexResults = await testComplexQueries();
        totalTests += complexResults.length;
        passedTests += complexResults.filter(r => r.success).length;

        // Test 3: Debug mode (optional)
        if (process.argv.includes('--debug')) {
            console.log('Phase 3: Debug Mode');
            const debugQuery = process.argv[process.argv.indexOf('--debug') + 1] ||
                "I'm looking for a full-time software engineer job paying at least $120,000";
            await testDebugMode(debugQuery);
            console.log('\n' + '='.repeat(80) + '\n');
        }

    } catch (error) {
        console.error('Test suite failed:', error.message);
    }

    // Summary
    const endTime = Date.now();
    const duration = ((endTime - startTime) / 1000).toFixed(2);

    console.log('TEST SUMMARY');
    console.log('============');
    console.log(`Passed: ${passedTests}/${totalTests} tests`);
    console.log(`Duration: ${duration} seconds`);
    console.log(`Model: gpt-4o-mini`);

    if (passedTests === totalTests) {
        console.log('All tests passed!');
    } else {
        console.log(`${totalTests - passedTests} tests failed`);
    }
}

// Command line interface
if (require.main === module) {
    if (process.argv.includes('--help')) {
        console.log(`
Usage: node live-api-test.js [options]

Options:
  --help          Show this help message
  --debug [query] Run debug mode with optional custom query
  
Examples:
  node live-api-test.js
  node live-api-test.js --debug
  node live-api-test.js --debug "Senior React developer at startup"
`);
        process.exit(0);
    }

    runAllTests().catch(console.error);
}