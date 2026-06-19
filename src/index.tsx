#!/usr/bin/env node

import React from 'react';
import { render } from 'ink';
import { ConfigManager } from './utils/config.js';
import App from './App.js';

const config = new ConfigManager();
render(React.createElement(App, { config }));
