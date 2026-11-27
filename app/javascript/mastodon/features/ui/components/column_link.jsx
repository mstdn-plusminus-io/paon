import PropTypes from 'prop-types';

import classNames from 'classnames';
import { useHistory, useLocation } from 'react-router-dom';

import { Icon }  from 'mastodon/components/icon';
import { NavLink } from 'mastodon/components/router';

const ColumnLink = ({ icon, text, to, href, method, badge, transparent, ...other }) => {
  const history = useHistory();
  useLocation(); // re-render on navigation, like the RR4 Link did
  const className = classNames('column-link', { 'column-link--transparent': transparent });
  const badgeElement = typeof badge !== 'undefined' ? <span className='column-link__badge'>{badge}</span> : null;
  const iconElement = typeof icon === 'string' ? <Icon id={icon} fixedWidth className='column-link__icon' /> : icon;

  // React Router 4 resolved `#` against the real location, while React
  // Router 5 resolves it against the route context, which lacks `/deck`
  // inside deck columns.
  const linkTo = to === '#' ? { pathname: history.location.pathname } : to;

  if (href) {
    return (
      <a href={href} className={className} data-method={method} title={text} {...other}>
        {iconElement}
        <span>{text}</span>
        {badgeElement}
      </a>
    );
  } else {
    return (
      <NavLink to={linkTo} className={className} title={text} {...other}>
        {iconElement}
        <span>{text}</span>
        {badgeElement}
      </NavLink>
    );
  }
};

ColumnLink.propTypes = {
  icon: PropTypes.oneOfType([PropTypes.string, PropTypes.node]).isRequired,
  text: PropTypes.string.isRequired,
  to: PropTypes.string,
  href: PropTypes.string,
  method: PropTypes.string,
  badge: PropTypes.node,
  transparent: PropTypes.bool,
};

export default ColumnLink;
