// Tools with a menu item, a shortcut or work in the background.
// Static imports only: Chrome misses events whose listeners are added late.
import suspend from './suspend/background.js';

export const BACKGROUND = [suspend];
