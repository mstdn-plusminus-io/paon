import PropTypes from 'prop-types';
import { useCallback, useMemo } from 'react';

import { defineMessages, useIntl } from 'react-intl';

import ImmutablePropTypes from 'react-immutable-proptypes';
import ImmutablePureComponent from 'react-immutable-pure-component';

import {
  DndContext,
  closestCenter,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { SortableContext, rectSortingStrategy } from '@dnd-kit/sortable';

import SensitiveButtonContainer from '../containers/sensitive_button_container';
import UploadContainer from '../containers/upload_container';
import UploadProgressContainer from '../containers/upload_progress_container';

const messages = defineMessages({
  screenReaderInstructions: { id: 'upload_form.drag_and_drop.instructions', defaultMessage: 'To pick up a media attachment, press space or enter. While dragging, use the arrow keys to move the media attachment in any given direction. Press space or enter again to drop the media attachment in its new position, or press escape to cancel.' },
  onDragStart: { id: 'upload_form.drag_and_drop.on_drag_start', defaultMessage: 'Picked up media attachment {item}.' },
  onDragOver: { id: 'upload_form.drag_and_drop.on_drag_over', defaultMessage: 'Media attachment {item} was moved.' },
  onDragEnd: { id: 'upload_form.drag_and_drop.on_drag_end', defaultMessage: 'Media attachment {item} was dropped.' },
  onDragCancel: { id: 'upload_form.drag_and_drop.on_drag_cancel', defaultMessage: 'Dragging was cancelled. Media attachment {item} was not moved.' },
});

// Reordering only adds pointer behaviour to the existing thumbnails: a mouse
// drag starts after 5px of movement and a touch drag after a long press, so
// clicks on the buttons and swipe scrolling keep working.
const SortableUploads = ({ mediaIds, onChangeOrder }) => {
  const intl = useIntl();

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 5 } }),
  );

  const handleDragEnd = useCallback(({ active, over }) => {
    if (over && active.id !== over.id) {
      onChangeOrder(active.id, over.id);
    }
  }, [onChangeOrder]);

  const accessibility = useMemo(() => ({
    // Keep the hidden screen reader nodes out of the uploads wrapper so its
    // :empty styling is unchanged.
    container: document.body,
    screenReaderInstructions: {
      draggable: intl.formatMessage(messages.screenReaderInstructions),
    },
    announcements: {
      onDragStart: ({ active }) => intl.formatMessage(messages.onDragStart, { item: active.id }),
      onDragOver: ({ active }) => intl.formatMessage(messages.onDragOver, { item: active.id }),
      onDragEnd: ({ active }) => intl.formatMessage(messages.onDragEnd, { item: active.id }),
      onDragCancel: ({ active }) => intl.formatMessage(messages.onDragCancel, { item: active.id }),
    },
  }), [intl]);

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={handleDragEnd}
      accessibility={accessibility}
    >
      <SortableContext items={mediaIds.toArray()} strategy={rectSortingStrategy}>
        {mediaIds.map(id => (
          <UploadContainer id={id} key={id} />
        ))}
      </SortableContext>
    </DndContext>
  );
};

SortableUploads.propTypes = {
  mediaIds: ImmutablePropTypes.list.isRequired,
  onChangeOrder: PropTypes.func.isRequired,
};

export default class UploadForm extends ImmutablePureComponent {

  static propTypes = {
    mediaIds: ImmutablePropTypes.list.isRequired,
    onChangeOrder: PropTypes.func.isRequired,
  };

  render () {
    const { mediaIds, onChangeOrder } = this.props;

    return (
      <div className='compose-form__upload-wrapper'>
        <UploadProgressContainer />
        <div className='compose-form__uploads-wrapper'>
          {!mediaIds.isEmpty() && (
            <SortableUploads mediaIds={mediaIds} onChangeOrder={onChangeOrder} />
          )}
        </div>

        {!mediaIds.isEmpty() && <SensitiveButtonContainer />}
      </div>
    );
  }

}
