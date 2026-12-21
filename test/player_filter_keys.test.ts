import { describe, expect, it } from 'vitest';
import { filterCampaignForPlayer } from '../src/core/player_filter';
import { fixtureMap } from './helpers/fixture_map';

// An ALLOW-LIST, not a deny-list: a key added to a served hex must be added
// here on purpose. `tags` once rode along unseen (player.js never drew them)
// and gave hidden features away. Same test as Flutter's filter_test.dart.
describe('the player payload', () => {
	it('carries exactly the keys the player map draws', () => {
		const m = fixtureMap();
		m.revealed.add('q1_r0'); // the hidden well, tagged 'oasis'
		const payload = filterCampaignForPlayer(m);
		expect(Object.keys(payload).sort()).toEqual(['campaign_name', 'grid', 'hexes', 'rivers', 'routes']);
		const hexes = payload.hexes as Record<string, unknown>[];
		expect(hexes.length).toBe(2);
		for (const h of hexes) {
			expect(Object.keys(h).sort()).toEqual(
				['color', 'display_id', 'feature', 'feature_variant', 'id', 'name', 'q', 'r', 'terrain', 'terrain_variant'],
			);
		}
		expect(JSON.stringify(payload)).not.toContain('oasis');
	});
});

// Design Q7: a hex migrated from the old terrain-as-structure files keeps its
// old fill as `color_override` ("dungeon" grey). Served as the hex's colour,
// it gives a HIDDEN feature away as surely as its name would.
describe('a hidden feature', () => {
	it('takes its colour override with it', async () => {
		const { Hex } = await import('../src/core/hex');
		const { parseJson } = await import('../src/core/json');
		const { terrainColors } = await import('../src/core/hex_data');
		const m = fixtureMap();
		const lair = Hex.fromJson(parseJson('{"q":3,"r":3,"terrain":"dungeon","feature_hidden":true}') as never)!;
		expect(lair.colorOverride).toBe('#5A5A6E');
		m.hexes.set(lair.id, lair);
		m.revealed.add(lair.id);
		const served = (filterCampaignForPlayer(m).hexes as Record<string, unknown>[]).find((h) => h.id === lair.id)!;
		expect(served.feature).toBeNull();
		expect(served.color).toBe(terrainColors[lair.terrain]);
	});

	it('keeps a shown feature’s colour override', async () => {
		const { Hex } = await import('../src/core/hex');
		const { parseJson } = await import('../src/core/json');
		const m = fixtureMap();
		const town = Hex.fromJson(parseJson('{"q":3,"r":3,"terrain":"city"}') as never)!;
		m.hexes.set(town.id, town);
		m.revealed.add(town.id);
		const served = (filterCampaignForPlayer(m).hexes as Record<string, unknown>[]).find((h) => h.id === town.id)!;
		expect(served.color).toBe('#C8A96E');
	});
});
