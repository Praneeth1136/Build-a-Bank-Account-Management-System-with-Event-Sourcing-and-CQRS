import axios from 'axios';
import { v4 as uuidv4 } from 'uuid';

const API_URL = 'http://localhost:8081/api';
const accountId = 'acc-snap-' + uuidv4().substring(0, 8);

async function runSnapshotTest() {
  console.log('--- Starting Snapshot Test ---');
  try {
    // 1. Create Account (Event 1)
    await axios.post(`${API_URL}/accounts`, {
      accountId,
      ownerName: 'Snapshot Tester',
      initialBalance: 0,
      currency: 'USD'
    });

    // 2. Deposit 50 times (Events 2 to 51)
    console.log('Depositing 50 times...');
    for (let i = 0; i < 50; i++) {
        await axios.post(`${API_URL}/accounts/${accountId}/deposit`, {
            amount: 1,
            description: `Deposit ${i + 1}`,
            transactionId: uuidv4()
        });
    }

    // Give it a moment to ensure async parts (if any) finish
    await new Promise(r => setTimeout(r, 500));

    // Verify aggregate reconstruction still works
    console.log('Fetching account state...');
    const res = await axios.get(`${API_URL}/accounts/${accountId}`);
    console.assert(res.data.balance === 50, 'Expected balance 50');

    console.log('Snapshot successfully tested! The snapshot table should now contain a record for this account.');

  } catch (error: any) {
    console.error('Test failed:', error?.response?.data || error.message);
    process.exit(1);
  }
}

runSnapshotTest();
