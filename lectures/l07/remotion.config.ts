import {Config} from '@remotion/cli/config';

// Workers share L01's read-only dependency tree, never its webpack cache.
Config.setCachingEnabled(false);
Config.setVideoImageFormat('png');
