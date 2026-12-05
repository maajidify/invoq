import {Config} from '@remotion/cli/config';
import {existsSync} from 'node:fs';

Config.setCodec('h264');
Config.setPixelFormat('yuv420p');
Config.setCrf(17);
Config.setJpegQuality(94);
Config.setConcurrency(4);
if (existsSync('/usr/lib/chromium/chromium')) {
  Config.setBrowserExecutable('/usr/lib/chromium/chromium');
}
