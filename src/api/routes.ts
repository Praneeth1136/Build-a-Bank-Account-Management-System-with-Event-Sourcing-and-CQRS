import { Router, Request, Response, NextFunction } from 'express';
import { AccountService } from '../application/AccountService';
import { QueryService } from '../application/QueryService';
import { ProjectionService } from '../application/ProjectionService';

export const setupRoutes = (
  accountService: AccountService,
  queryService: QueryService,
  projectionService: ProjectionService
): Router => {
  const router = Router();

  // Utility to handle async route errors
  const asyncHandler = (fn: Function) => (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };

  // Commands
  router.post('/accounts', asyncHandler(async (req: Request, res: Response) => {
    const { accountId, ownerName, initialBalance, currency } = req.body;
    if (!accountId || !ownerName || initialBalance === undefined || !currency) {
      return res.status(400).json({ error: 'Missing required fields' });
    }
    
    await accountService.createAccount(accountId, ownerName, initialBalance, currency);
    res.status(202).json({ message: 'Account created command accepted' });
  }));

  router.post('/accounts/:accountId/deposit', asyncHandler(async (req: Request, res: Response) => {
    const { accountId } = req.params;
    const { amount, description, transactionId } = req.body;
    if (amount <= 0 || !transactionId) {
       return res.status(400).json({ error: 'Invalid amount or missing transactionId' });
    }
    
    await accountService.deposit(accountId, amount, description, transactionId);
    res.status(202).json({ message: 'Deposit command accepted' });
  }));

  router.post('/accounts/:accountId/withdraw', asyncHandler(async (req: Request, res: Response) => {
    const { accountId } = req.params;
    const { amount, description, transactionId } = req.body;
    if (amount <= 0 || !transactionId) {
      return res.status(400).json({ error: 'Invalid amount or missing transactionId' });
    }
    
    await accountService.withdraw(accountId, amount, description, transactionId);
    res.status(202).json({ message: 'Withdraw command accepted' });
  }));

  router.post('/accounts/:accountId/close', asyncHandler(async (req: Request, res: Response) => {
    const { accountId } = req.params;
    const { reason } = req.body;
    
    await accountService.closeAccount(accountId, reason || '');
    res.status(202).json({ message: 'Close account command accepted' });
  }));

  // Queries
  router.get('/accounts/:accountId', asyncHandler(async (req: Request, res: Response) => {
    const { accountId } = req.params;
    const account = await queryService.getAccount(accountId);
    if (!account) {
      return res.status(404).json({ error: 'Account not found' });
    }
    res.status(200).json(account);
  }));

  router.get('/accounts/:accountId/events', asyncHandler(async (req: Request, res: Response) => {
    const { accountId } = req.params;
    const events = await queryService.getAccountEvents(accountId);
    res.status(200).json(events);
  }));

  router.get('/accounts/:accountId/balance-at/:timestamp', asyncHandler(async (req: Request, res: Response) => {
    const { accountId, timestamp } = req.params;
    const result = await queryService.getBalanceAtTimestamp(accountId, timestamp);
    if (!result) {
      return res.status(404).json({ error: 'Account not found at that time' });
    }
    res.status(200).json(result);
  }));

  router.get('/accounts/:accountId/transactions', asyncHandler(async (req: Request, res: Response) => {
    const { accountId } = req.params;
    const page = parseInt(req.query.page as string) || 1;
    const pageSize = parseInt(req.query.pageSize as string) || 10;
    
    const result = await queryService.getTransactionHistory(accountId, page, pageSize);
    res.status(200).json(result);
  }));

  // System/Admin
  router.post('/projections/rebuild', asyncHandler(async (req: Request, res: Response) => {
    await projectionService.rebuildProjections();
    res.status(202).json({ message: 'Projection rebuild initiated.' });
  }));

  router.get('/projections/status', asyncHandler(async (req: Request, res: Response) => {
    const status = await projectionService.getStatus();
    res.status(200).json(status);
  }));

  // Error Handler Middleware
  router.use((err: Error, req: Request, res: Response, next: NextFunction) => {
    console.error(err);
    if (err.message === 'Account already created' || 
        err.message === 'Account not found' && req.method === 'POST') {
      // Create endpoint specific: 409 Conflict if account already created
      if (err.message === 'Account already created') {
        return res.status(409).json({ error: err.message });
      }
    }
    
    if (err.message === 'Account not found') {
      return res.status(404).json({ error: err.message });
    }
    
    if (err.message.includes('Insufficient funds') || 
        err.message.includes('closed') ||
        err.message.includes('zero to be closed')) {
      return res.status(409).json({ error: err.message });
    }
    
    res.status(500).json({ error: 'Internal Server Error' });
  });

  return router;
};
