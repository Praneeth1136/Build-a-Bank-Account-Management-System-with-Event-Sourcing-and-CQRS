import axios from 'axios';
import { v4 as uuidv4 } from 'uuid';

const API_URL = 'http://localhost:8081/api';
const accountId = 'acc-test-' + uuidv4().substring(0, 8);
const ownerName = 'Jane Doe';

async function runTests() {
  console.log('--- Starting Tests ---');
  try {
    // 1. Create Account
    console.log(`\nCreating account ${accountId}...`);
    let res = await axios.post(`${API_URL}/accounts`, {
      accountId,
      ownerName,
      initialBalance: 0,
      currency: 'USD'
    });
    console.assert(res.status === 202, 'Expected 202 Accepted for account creation');
    
    // Test duplicate creation
    try {
      await axios.post(`${API_URL}/accounts`, {
        accountId,
        ownerName,
        initialBalance: 0,
        currency: 'USD'
      });
      console.error('Should have failed for duplicate account');
    } catch (e: any) {
      console.assert(e.response.status === 409, 'Expected 409 Conflict for duplicate');
    }

    // 2. Deposit Money
    console.log(`\nDepositing money...`);
    const depositTxId = uuidv4();
    res = await axios.post(`${API_URL}/accounts/${accountId}/deposit`, {
      amount: 100.50,
      description: 'Initial deposit',
      transactionId: depositTxId
    });
    console.assert(res.status === 202, 'Expected 202 Accepted for deposit');

    // Wait a brief moment for projections (even though sync, just in case)
    await new Promise(r => setTimeout(r, 100));

    // 3. Get Account State
    console.log(`\nFetching account state...`);
    res = await axios.get(`${API_URL}/accounts/${accountId}`);
    console.assert(res.status === 200, 'Expected 200 OK for get account');
    console.assert(res.data.balance === 100.50, 'Expected balance 100.50');
    console.assert(res.data.status === 'OPEN', 'Expected status OPEN');

    // 4. Withdraw Money
    console.log(`\nWithdrawing money...`);
    const withdrawTxId = uuidv4();
    res = await axios.post(`${API_URL}/accounts/${accountId}/withdraw`, {
      amount: 50.00,
      description: 'First withdrawal',
      transactionId: withdrawTxId
    });
    console.assert(res.status === 202, 'Expected 202 Accepted for withdrawal');

    // Test insufficient funds
    try {
      await axios.post(`${API_URL}/accounts/${accountId}/withdraw`, {
        amount: 200.00,
        description: 'Should fail',
        transactionId: uuidv4()
      });
    } catch (e: any) {
      console.assert(e.response.status === 409, 'Expected 409 Conflict for insufficient funds');
    }

    // Wait and get state again
    await new Promise(r => setTimeout(r, 100));
    res = await axios.get(`${API_URL}/accounts/${accountId}`);
    console.assert(res.data.balance === 50.50, 'Expected balance 50.50 after withdrawal');

    // 5. Get Full Event Stream
    console.log(`\nFetching event stream...`);
    res = await axios.get(`${API_URL}/accounts/${accountId}/events`);
    console.assert(res.data.length === 3, 'Expected 3 events (Create, Deposit, Withdraw)');

    // 6. Test Time Travel (Balance At Timestamp)
    console.log(`\nTesting Time Travel...`);
    const depositEvent = res.data.find((e: any) => e.eventType === 'MoneyDeposited');
    // Time travel just after deposit
    const timeAtDeposit = new Date(new Date(depositEvent.timestamp).getTime() + 10).toISOString();
    res = await axios.get(`${API_URL}/accounts/${accountId}/balance-at/${encodeURIComponent(timeAtDeposit)}`);
    console.assert(res.status === 200, 'Expected 200 OK for time travel');
    console.assert(res.data.balanceAt === 100.50, 'Expected balance 100.50 at that time');

    // 7. Test Paginated Transaction History
    console.log(`\nTesting Paginated TX History...`);
    res = await axios.get(`${API_URL}/accounts/${accountId}/transactions?page=1&pageSize=10`);
    console.assert(res.data.totalCount === 2, 'Expected 2 transactions in history');
    
    // 8. Close Account
    console.log(`\nClosing account...`);
    // Need to empty account first
    await axios.post(`${API_URL}/accounts/${accountId}/withdraw`, {
      amount: 50.50,
      description: 'Emptying account',
      transactionId: uuidv4()
    });
    res = await axios.post(`${API_URL}/accounts/${accountId}/close`, {
      reason: 'Customer requested'
    });
    console.assert(res.status === 202, 'Expected 202 Accepted for closing account');

    // Test Project Status
    console.log(`\nTesting Projection Status...`);
    res = await axios.get(`${API_URL}/projections/status`);
    console.assert(res.status === 200, 'Expected 200 OK');
    console.log('Status: ', res.data);

    // Test Projection Rebuild
    console.log(`\nTesting Projection Rebuild...`);
    res = await axios.post(`${API_URL}/projections/rebuild`);
    console.assert(res.status === 202, 'Expected 202 Accepted');

    console.log('\n--- All Tests Passed Successfully ---');

  } catch (error: any) {
    console.error('Test failed:', error?.response?.data || error.message);
    process.exit(1);
  }
}

runTests();
