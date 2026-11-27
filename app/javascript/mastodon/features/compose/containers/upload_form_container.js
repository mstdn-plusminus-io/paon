import { connect } from 'react-redux';

import { changeMediaOrder } from '../../../actions/compose';
import UploadForm from '../components/upload_form';

const mapStateToProps = state => ({
  mediaIds: state.getIn(['compose', 'media_attachments']).map(item => item.get('id')),
});

const mapDispatchToProps = dispatch => ({

  onChangeOrder (a, b) {
    dispatch(changeMediaOrder(a, b));
  },

});

export default connect(mapStateToProps, mapDispatchToProps)(UploadForm);
