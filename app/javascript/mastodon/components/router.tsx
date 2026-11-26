import PropTypes from 'prop-types';
import type { PropsWithChildren } from 'react';
import React from 'react';

import type {
  LocationDescriptor,
  LocationDescriptorObject,
  Path,
} from 'history';
import { createBrowserHistory, parsePath } from 'history';
import type { RouteComponentProps } from 'react-router';
import { Router as OriginalRouter, withRouter } from 'react-router';

import { layoutFromWindow } from 'mastodon/is_mobile';

interface MastodonLocationState {
  fromMastodon?: boolean;
  mastodonModalKey?: string;
}

type LocationState = MastodonLocationState | null | undefined;

type HistoryPath = Path | LocationDescriptor<LocationState>;

const browserHistory = createBrowserHistory<LocationState>();
const originalPush = browserHistory.push.bind(browserHistory);
const originalReplace = browserHistory.replace.bind(browserHistory);

// React Router 5 passes location objects (e.g. from `<Redirect>`) as well as
// plain paths, so accept both.
function normalizePath(
  path: HistoryPath,
  state?: LocationState,
): LocationDescriptorObject<LocationState> {
  let location: LocationDescriptorObject<LocationState>;

  if (typeof path === 'string') {
    const { pathname, search, hash } = parsePath(path);
    location = { pathname, search, hash };
  } else {
    location = { ...path };
  }

  if (location.state === undefined && state !== undefined) {
    location.state = state;
  }

  if (
    layoutFromWindow() === 'multi-column' &&
    location.pathname &&
    !location.pathname.startsWith('/deck')
  ) {
    location.pathname = `/deck${location.pathname}`;
  }

  return location;
}

browserHistory.push = (path: HistoryPath, state?: MastodonLocationState) => {
  const location = normalizePath(path, state);

  location.state = location.state ?? {};
  location.state.fromMastodon = true;

  originalPush(location);
};

browserHistory.replace = (path: HistoryPath, state?: MastodonLocationState) => {
  const location = normalizePath(path, state);

  if (!location.pathname) return;

  if (browserHistory.location.state?.fromMastodon) {
    location.state = location.state ?? {};
    location.state.fromMastodon = true;
  }

  originalReplace(location);
};

// React Router 5 dropped the legacy `router` context of React Router 4, but
// many class components still read it through `contextTypes`, so provide it
// again in the shape they expect.
class LegacyRouterContext extends React.Component<
  PropsWithChildren<RouteComponentProps>
> {
  static childContextTypes = {
    router: PropTypes.object,
  };

  getChildContext() {
    const { history, location, match } = this.props;

    return {
      router: {
        history,
        route: { location, match },
      },
    };
  }

  render() {
    return this.props.children;
  }
}

const LegacyRouterContextProvider = withRouter(LegacyRouterContext);

export const Router: React.FC<PropsWithChildren> = ({ children }) => {
  return (
    <OriginalRouter history={browserHistory}>
      <LegacyRouterContextProvider>{children}</LegacyRouterContextProvider>
    </OriginalRouter>
  );
};
