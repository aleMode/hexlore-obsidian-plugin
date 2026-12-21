// The player page (assets/player/), plus the party marker
// (party_script.ts), added to the page as served.

import featureGlyphs from '../../assets/player/feature_glyphs.js?raw';
import indexHtml from '../../assets/player/index.html?raw';
import playerCss from '../../assets/player/player.css?raw';
import playerJs from '../../assets/player/player.js?raw';
import renderSpec from '../../assets/player/render_spec.js?raw';
import terrainGlyphs from '../../assets/player/terrain_glyphs.js?raw';
import textureSpec from '../../assets/player/texture_spec.js?raw';
import textureTables from '../../assets/player/texture_tables.js?raw';
import { PARTY_JS, withPartyScript } from './party_script';

export const PLAYER_ASSETS: Readonly<Record<string, string>> = {
	'index.html': withPartyScript(indexHtml),
	'party.js': PARTY_JS,
	'player.css': playerCss,
	'player.js': playerJs,
	'render_spec.js': renderSpec,
	'feature_glyphs.js': featureGlyphs,
	'terrain_glyphs.js': terrainGlyphs,
	'texture_tables.js': textureTables,
	'texture_spec.js': textureSpec,
};
