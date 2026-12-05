import {Composition} from 'remotion';
import {InvoqDemo} from './InvoqDemo';

export const Root = () => (
  <Composition id="InvoqDemo" component={InvoqDemo}
    width={1920} height={1080} fps={30} durationInFrames={1200}/>
);
