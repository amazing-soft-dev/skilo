# Embedded C/C++ and firmware

Source: James Grenning, "Test-Driven Development for Embedded C" (Pragmatic Bookshelf), and the CppUTest and Unity (ThrowTheSwitch) docs.

## Dual targeting

Most firmware logic doesn't need the hardware. Build and test it **on the host first** (fast, debuggable), then on the target.

| Stage | Where | Catches |
|---|---|---|
| 1. host unit | PC compiler, CppUTest / Unity / GoogleTest | logic, state machines, protocol parsing, drivers against fake registers |
| 2. target unit | eval board or simulator (QEMU, Renode) running the same tests | compiler, endianness, word-size and alignment differences |
| 3. hardware-in-the-loop (HIL) | real board with instruments | timing, electrical behavior, real peripherals |
| 4. manual or bench | lab | feel, EMC, environment |

Run stage 1 every TDD cycle. Run stages 2–3 in CI or nightly, and record what wasn't run.

## Seams for hardware

- **Hardware abstraction layer (HAL):** drivers call `hal_write_reg(addr, value)`, not raw pointers, so tests swap in a fake that records writes.
- **Register fakes:** point a driver at an array of fake registers and assert the bit patterns.
- **Link-time substitution:** link the test build against fake implementations of `hal_*.c`.
- **Function pointers** for runtime swapping when you need it.
- Tools: CMock (with Unity), FFF (Fake Function Framework), CppUTest mocks.

## Rules

- Make time an injected tick source. Test timer wrap-around (for example `uint32_t` ms overflow after about 49.7 days).
- Interrupts: put the ISR body in a plain function you can call from a test, and test the shared buffer with the race in mind.
- No dynamic allocation in production? Then none in the fakes either. Keep the test build's constraints close to the target's.
- Check host versus target differences explicitly: `sizeof(int)`, signedness of `char`, packing, endianness.

## RED example (Unity)

```c
void test_LedDriver_TurnOnLedOne(void) {
    uint16_t virtualLeds = 0xFFFF;
    LedDriver_Create(&virtualLeds);
    LedDriver_TurnOn(1);
    TEST_ASSERT_EQUAL_HEX16(0x0001, virtualLeds);
}
```

This is Grenning's LedDriver example: the driver writes to a variable that stands in for the memory-mapped register.

## Embedded-specific cases to consider

Power-on defaults, brown-out and watchdog reset recovery, buffer full or empty, CRC and checksum errors, sensor out of range or disconnected, debounce, timer overflow, flash write failure and wear, low-power entry and exit, boot with corrupted config.
