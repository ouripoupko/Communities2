import { useCallback, useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { fetchHistory } from '../store/slices/currencySlice';
import { useEventStream } from './useEventStream';

/**
 * The user's account history in a community (account: its number, 0 if
 * unknown yet). Reads it all once, then, on each of the community's
 * transactions that emitted events, what came after: the event stream only
 * says when to read, since its events do not carry the ledger index the
 * history pages by, and reading on from the cursors also catches what the
 * stream missed.
 */
export function useAccountHistory(communityId: string, account: number) {
  const dispatch = useAppDispatch();
  const history = useAppSelector((state) => state.currency.history[communityId]);

  const read = useCallback(() => {
    if (communityId && account > 0) dispatch(fetchHistory({ contractId: communityId, account }));
  }, [communityId, account, dispatch]);

  useEffect(() => {
    read();
  }, [read]);

  useEventStream('contract_write', useCallback((event) => {
    if (event.contract === communityId && event.logs?.length) read();
  }, [communityId, read]));

  return history?.account === account ? history : undefined;
}
