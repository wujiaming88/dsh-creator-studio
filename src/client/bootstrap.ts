import { PLUGIN_ID } from '../shared/constants';
import { createClientPlugin } from './factory';

const runtime = window as any;

runtime.__ModuleLoader__.load({
  id: PLUGIN_ID,
  factory(require: (id: string) => any) {
    return createClientPlugin(require('react'));
  },
});
