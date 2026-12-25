import { render } from 'preact';
import { App } from './App';
import { installWikiLinks } from './wiki';
import './style.css';

installWikiLinks();
render(<App />, document.getElementById('app') as HTMLElement);
