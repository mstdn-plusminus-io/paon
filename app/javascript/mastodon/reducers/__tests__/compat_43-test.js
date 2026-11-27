import { ACCOUNT_BLOCK_SUCCESS } from 'mastodon/actions/accounts';
import { DOMAIN_BLOCK_SUCCESS } from 'mastodon/actions/domain_blocks';
import { SUGGESTIONS_DISMISS, SUGGESTIONS_FETCH_SUCCESS } from 'mastodon/actions/suggestions';
import { TIMELINE_EXPAND_SUCCESS, TIMELINE_INSERT, TIMELINE_SUGGESTIONS } from 'mastodon/actions/timelines';

import suggestionsReducer from '../suggestions';
import timelinesReducer from '../timelines';

describe('Mastodon 4.3 follow suggestion state', () => {
  const fetched = () => suggestionsReducer(undefined, {
    type: SUGGESTIONS_FETCH_SUCCESS,
    suggestions: [
      { account: { id: '1' }, sources: ['featured'] },
      { account: { id: '2' }, sources: ['friends_of_friends'] },
      { account: { id: '3' }, sources: ['most_followed'] },
    ],
  });

  it('keeps source hints and removes immutable suggestion records on dismiss', () => {
    let state = fetched();

    expect(state.getIn(['items', 0, 'sources']).toJS()).toEqual(['featured']);

    state = suggestionsReducer(state, { type: SUGGESTIONS_DISMISS, id: '1' });

    expect(state.get('items').map(x => x.get('account')).toJS()).toEqual(['2', '3']);
  });

  // Block, mute and domain-block handling intentionally stays as in the
  // pre-4.3 reducer, so the explore suggestions keep their previous behaviour.
  it('keeps the pre-4.3 handling of block and domain-block actions', () => {
    let state = fetched();

    state = suggestionsReducer(state, { type: ACCOUNT_BLOCK_SUCCESS, relationship: { id: '2' } });
    state = suggestionsReducer(state, { type: DOMAIN_BLOCK_SUCCESS, accounts: ['3'] });

    expect(state.get('items').map(x => x.get('account')).toJS()).toEqual(['1', '2', '3']);
  });
});

describe('Mastodon 4.3 inline suggestions timeline marker', () => {
  const expand = (statuses, next = '/api/v1/timelines/home?max_id=1') => ({
    type: TIMELINE_EXPAND_SUCCESS,
    timeline: 'home',
    statuses,
    next,
    partial: false,
    isLoadingRecent: false,
    usePendingItems: false,
  });

  it('inserts the carousel once and preserves it when older statuses are loaded', () => {
    let state = timelinesReducer(undefined, expand([{ id: '300' }, { id: '200' }, { id: '100' }]));

    state = timelinesReducer(state, {
      type: TIMELINE_INSERT,
      timeline: 'home',
      key: TIMELINE_SUGGESTIONS,
      index: 2,
    });
    state = timelinesReducer(state, {
      type: TIMELINE_INSERT,
      timeline: 'home',
      key: TIMELINE_SUGGESTIONS,
      index: 1,
    });

    expect(state.getIn(['home', 'items']).toJS()).toEqual(['300', '200', TIMELINE_SUGGESTIONS, '100']);

    state = timelinesReducer(state, expand([{ id: '90' }], null));

    expect(state.getIn(['home', 'items']).toJS()).toEqual(['300', '200', TIMELINE_SUGGESTIONS, '100', '90']);
  });
});
