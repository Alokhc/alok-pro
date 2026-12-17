import AdminTop from '../../AdminTop';
import ProjectForm from '../ProjectForm';

export default function NewProject() {
  return (<><AdminTop /><div className="wrap"><h1 className="t">New project</h1><p className="sub">Fill in what you have. You can come back and add the video or links later.</p><ProjectForm /></div></>);
}
