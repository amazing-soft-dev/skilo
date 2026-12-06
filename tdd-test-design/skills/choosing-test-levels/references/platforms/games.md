# Games

Real-world reference: Rare's "Automated Testing of Gameplay Features in Sea of Thieves" (GDC 2019). They wrote automated gameplay tests from the start, mostly unit and integration tests, and ran core tests before every check-in. Their stated goals were confidence in a live-service build and less crunch.

## Levels

| Level | Unity | Unreal | Godot | Use for |
|---|---|---|---|---|
| unit (no engine loop) | Test Framework **Edit Mode** `[Test]` | Automation Spec / low-level tests | GUT, gdUnit4 | rules: damage, cooldowns, inventory, economy, AI decisions |
| integration (engine loop) | **Play Mode** `[UnityTest]` coroutines | functional tests, actor tests | scene tests | physics, spawning, animation events, input → action |
| e2e / smoke | build + bot or replay | Gauntlet | headless run | boot to menu, load each level, a scripted play-through |
| performance | Performance Testing package | Insights + automation | profiler | frame budget, memory, load time |

## Rules

- Keep game rules in plain classes that don't depend on the engine loop, so most tests run in edit mode in milliseconds.
- Time: inject a clock or `deltaTime` provider. Never use real time in a test.
- Randomness: seed it, and assert properties ("damage within 10–20"), not exact rolls.
- Unity: default to `[Test]`. Use `[UnityTest]` only when you need to wait frames. Play Mode tests that need a scene should load a minimal test scene.
- Avoid asserting on exact float equality. Use a tolerance.
- Deterministic lockstep or networking: run the simulation twice with the same inputs and assert the same state hash.

## RED example (Unity Edit Mode, NUnit)

```csharp
[Test]
public void Ability_IsRefused_JustBeforeCooldownEnds()
{
    var clock = new FakeClock(0f);
    var ability = new Ability(cooldown: 5f, clock);
    ability.Use();
    clock.Now = 4.999f;
    Assert.IsFalse(ability.CanUse());
}
```

## Game-specific cases to consider

Pause and resume, frame-rate independence (30 vs 144 fps), save and load round-trip (a property), level transitions, input rebinding, controller disconnect, localization length, accessibility options (subtitles, colorblind modes), network lag, packet loss and reconnect, economy exploits (negative quantities, duplication).
