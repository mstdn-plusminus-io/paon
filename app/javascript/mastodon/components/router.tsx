import PropTypes from 'prop-types';
import type { PropsWithChildren } from 'react';
import React from 'react';

import { createBrowserHistory } from 'history';
import type { RouteComponentProps } from 'react-router';
import { Router as OriginalRouter, withRouter } from 'react-router';

import { layoutFromWindow } from 'mastodon/is_mobile';

interface MastodonLocationState {
  fromMastodon?: boolean;
  mastodonModalKey?: string;
}

const browserHistory = createBrowserHistory<
  MastodonLocationState | undefined
>();
const originalPush = browserHistory.push.bind(browserHistory);
const originalReplace = browserHistory.replace.bind(browserHistory);

browserHistory.push = (path: string, state?: MastodonLocationState) => {
  state = state ?? {};
  state.fromMastodon = true;

  if (layoutFromWindow() === 'multi-column' && !path.startsWith('/deck')) {
    originalPush(`/deck${path}`, state);
  } else {
    originalPush(path, state);
  }
};

browserHistory.replace = (path: string, state?: MastodonLocationState) => {
  if (browserHistory.location.state?.fromMastodon) {
    state = state ?? {};
    state.fromMastodon = true;
  }

  if (layoutFromWindow() === 'multi-column' && !path.startsWith('/deck')) {
    originalReplace(`/deck${path}`, state);
  } else {
    originalReplace(path, state);
  }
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
