import PropTypes from 'prop-types';

import { FormattedMessage } from 'react-intl';

import ImmutablePropTypes from 'react-immutable-proptypes';
import ImmutablePureComponent from 'react-immutable-pure-component';

import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import spring from 'react-motion/lib/spring';

import { Icon }  from 'mastodon/components/icon';

import Motion from '../../ui/util/optional_motion';

class Upload extends ImmutablePureComponent {

  static contextTypes = {
    router: PropTypes.object,
  };

  static propTypes = {
    media: ImmutablePropTypes.map.isRequired,
    onUndo: PropTypes.func.isRequired,
    onOpenFocalPoint: PropTypes.func.isRequired,
    nodeRef: PropTypes.func,
    sortableStyle: PropTypes.object,
    sortableListeners: PropTypes.object,
  };

  handleUndoClick = e => {
    e.stopPropagation();
    this.props.onUndo(this.props.media.get('id'));
  };

  handleFocalPointClick = e => {
    e.stopPropagation();
    this.props.onOpenFocalPoint(this.props.media.get('id'));
  };

  render () {
    const { media, nodeRef, sortableStyle, sortableListeners } = this.props;

    if (!media) {
      return null;
    }

    const focusX = media.getIn(['meta', 'focus', 'x']);
    const focusY = media.getIn(['meta', 'focus', 'y']);
    const x = ((focusX /  2) + .5) * 100;
    const y = ((focusY / -2) + .5) * 100;

    return (
      <div className='compose-form__upload' ref={nodeRef} style={sortableStyle} {...sortableListeners}>
        <Motion defaultStyle={{ scale: 0.8 }} style={{ scale: spring(1, { stiffness: 180, damping: 12 }) }}>
          {({ scale }) => (
            <div className='compose-form__upload-thumbnail' style={{ transform: `scale(${scale})`, backgroundImage: `url(${media.get('preview_url') || media.get('preview_remote_url')})`, backgroundPosition: `${x}% ${y}%` }}>
              <div className='compose-form__upload__actions'>
                <button type='button' className='icon-button' onClick={this.handleUndoClick}><Icon id='times' /> <FormattedMessage id='upload_form.undo' defaultMessage='Delete' /></button>
                <button type='button' className='icon-button' onClick={this.handleFocalPointClick}><Icon id='pencil' /> <FormattedMessage id='upload_form.edit' defaultMessage='Edit' /></button>
              </div>

              {(media.get('description') || '').length === 0 && (
                <div className='compose-form__upload__warning'>
                  <button type='button' className='icon-button' onClick={this.handleFocalPointClick}><Icon id='info-circle' /> <FormattedMessage id='upload_form.description_missing' defaultMessage='No description added' /></button>
                </div>
              )}
            </div>
          )}
        </Motion>
      </div>
    );
  }

}

// Only pointer listeners are attached, so the thumbnail keeps its markup,
// attributes and tab order; inline styles exist only while dragging.
const SortableUpload = (props) => {
  const { setNodeRef, listeners, transform, transition, isDragging } = useSortable({ id: props.id });

  const sortableStyle = (transform || transition || isDragging) ? {
    // Thumbnails differ in width, so the others are scaled to the slot they
    // move to while the dragged one keeps its size under the pointer.
    transform: isDragging ? CSS.Translate.toString(transform) : CSS.Transform.toString(transform),
    transformOrigin: '0 0',
    transition,
    position: isDragging ? 'relative' : undefined,
    zIndex: isDragging ? 3 : undefined,
  } : undefined;

  return (
    <Upload
      {...props}
      nodeRef={setNodeRef}
      sortableStyle={sortableStyle}
      sortableListeners={listeners}
    />
  );
};

SortableUpload.propTypes = {
  id: PropTypes.string.isRequired,
};

export default SortableUpload;
