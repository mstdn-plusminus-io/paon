import PropTypes from 'prop-types';
import type { PropsWithChildren } from 'react';
import React, { forwardRef, useCallback } from 'react';

import type { LinkProps, NavLinkProps } from 'react-router-dom';
import {
  Link as OriginalLink,
  NavLink as OriginalNavLink,
  useHistory,
  useLocation,
} from 'react-router-dom';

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

const isModifiedEvent = (e: React.MouseEvent) =>
  !!(e.metaKey || e.altKey || e.ctrlKey || e.shiftKey);

// React Router 4 always pushed a new entry; React Router 5 replaces the entry
// when `to` equals the current location.
const usePushOnClick = (
  to: LinkProps['to'],
  replace: LinkProps['replace'],
  target: LinkProps['target'],
  onClick: LinkProps['onClick'],
) => {
  const history = useHistory();
  const location = useLocation();

  return useCallback(
    (e: React.MouseEvent<HTMLAnchorElement>) => {
      onClick?.(e);

      if (
        replace ||
        e.defaultPrevented ||
        e.button !== 0 ||
        (target && target !== '_self') ||
        isModifiedEvent(e)
      ) {
        return;
      }

      e.preventDefault();
      history.push(typeof to === 'function' ? to(location) : to);
    },
    [history, location, onClick, replace, target, to],
  );
};

export const Link = forwardRef<HTMLAnchorElement, LinkProps>(
  ({ onClick, ...props }, ref) => {
    const handleClick = usePushOnClick(
      props.to,
      props.replace,
      props.target,
      onClick,
    );

    return <OriginalLink ref={ref} {...props} onClick={handleClick} />;
  },
);

Link.displayName = 'Link';

export const NavLink = forwardRef<HTMLAnchorElement, NavLinkProps>(
  ({ onClick, ...props }, ref) => {
    const handleClick = usePushOnClick(
      props.to,
      props.replace,
      props.target,
      onClick,
    );

    return <OriginalNavLink ref={ref} {...props} onClick={handleClick} />;
  },
);

NavLink.displayName = 'NavLink';
