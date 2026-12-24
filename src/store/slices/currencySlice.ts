import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import {
  getAccountHistory,
  getAccounts,
  getCurrency,
  getPolicies,
  type Account,
  type CurrencyState,
  type HistoryCursors,
  type HistoryEntry,
  type Policy,
} from '../../services/contracts/community';

/** The user's account history in a community, and where to read on from. */
export interface AccountHistory {
  account: number;
  entries: HistoryEntry[]; // oldest first
  cursors: HistoryCursors | null; // null until the first read
  loading: boolean;
  error?: string;
}

// A community's currency: its accounts, its policies, and where the balances
// stand (calculated up to which day).
interface CurrencySliceState {
  communityAccounts: Record<string, Account[]>; // contractId -> accounts
  communityPolicies: Record<string, Policy[]>; // contractId -> policies
  communityCurrency: Record<string, CurrencyState>; // contractId -> balances' state
  currencyLoading: Record<string, boolean>; // contractId -> loading status
  history: Record<string, AccountHistory>; // contractId -> the user's account history
}

const initialState: CurrencySliceState = {
  communityAccounts: {},
  communityPolicies: {},
  communityCurrency: {},
  currencyLoading: {},
  history: {},
};

export const fetchCurrency = createAsyncThunk(
  'currency/fetchCurrency',
  async (args: { contractId: string }) => {
    const [accounts, policies, currency] = await Promise.all([
      getAccounts(args.contractId),
      getPolicies(args.contractId),
      getCurrency(args.contractId),
    ]);
    return { contractId: args.contractId, accounts, policies, currency };
  },
);

/**
 * Reads the user's account history (account: its number): all of it the
 * first time, then only what came after the last read.
 */
export const fetchHistory = createAsyncThunk(
  'currency/fetchHistory',
  async (args: { contractId: string; account: number }, { getState }) => {
    const known = (getState() as { currency: CurrencySliceState }).currency.history[args.contractId];
    const cursors = known?.account === args.account ? known.cursors ?? undefined : undefined;
    const page = await getAccountHistory(args.contractId, args.account, cursors);
    return { ...page, fresh: !cursors };
  },
);

const currencySlice = createSlice({
  name: 'currency',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchCurrency.pending, (state, action) => {
        state.currencyLoading[action.meta.arg.contractId] = true;
      })
      .addCase(fetchCurrency.fulfilled, (state, action) => {
        const { contractId, accounts, policies, currency } = action.payload;
        state.currencyLoading[contractId] = false;
        state.communityAccounts[contractId] = accounts;
        state.communityPolicies[contractId] = policies;
        state.communityCurrency[contractId] = currency;
      })
      .addCase(fetchCurrency.rejected, (state, action) => {
        if (action.meta.arg) {
          state.currencyLoading[action.meta.arg.contractId] = false;
        }
      })
      .addCase(fetchHistory.pending, (state, action) => {
        const { contractId, account } = action.meta.arg;
        const known = state.history[contractId];
        if (known?.account === account) known.loading = true;
        else state.history[contractId] = { account, entries: [], cursors: null, loading: true };
      })
      .addCase(fetchHistory.fulfilled, (state, action) => {
        const { contractId, account } = action.meta.arg;
        const known = state.history[contractId];
        if (!known || known.account !== account) return;
        const { entries, cursors, fresh } = action.payload;
        // Reads may overlap (two events in a row): keep each entry once.
        const seen = new Set(fresh ? [] : known.entries.map((e) => e.key));
        known.entries = [...(fresh ? [] : known.entries), ...entries.filter((e) => !seen.has(e.key))];
        known.cursors = cursors;
        known.loading = false;
        known.error = undefined;
      })
      .addCase(fetchHistory.rejected, (state, action) => {
        const known = state.history[action.meta.arg.contractId];
        if (!known || known.account !== action.meta.arg.account) return;
        known.loading = false;
        known.error = action.error.message ?? 'Failed to read the history.';
      });
  },
});

export default currencySlice.reducer;
