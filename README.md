# gamepad-bridge

MakeCode blocks for an Xbox gamepad. The gamepad is connected to a computer, and the gamepad-bridge web app sends its state to the micro:bit over Bluetooth.

Bloczki MakeCode do pada Xbox. Pad jest połączony z komputerem, a aplikacja gamepad-bridge wysyła jego stan do micro:bita przez Bluetooth.

## Requirements / Wymagania

- micro:bit V2
- **Project settings → No Pairing Required** / **Ustawienia projektu → No Pairing Required**
- no `radio` blocks, they do not work together with Bluetooth / bez bloczków `radio`, nie działają razem z Bluetooth

## Example / Przykład

Stop the vehicle when the gamepad disconnects, otherwise it may keep its last speed.

Zatrzymaj pojazd, gdy pad się rozłączy. Inaczej może dalej jechać z ostatnią prędkością.

```blocks
gamepad.onDisconnected(function () {
    basic.showIcon(IconNames.No)
})
gamepad.onButton(GamepadButton.A, GamepadButtonEvent.Pressed, function () {
    basic.showIcon(IconNames.Heart)
})
basic.forever(function () {
    if (gamepad.isConnected()) {
        led.plotBarGraph(gamepad.trigger(GamepadSide.Right), 100)
    }
})
```

> Open this page at [https://makecode.microbit.org/](https://makecode.microbit.org/)

#### Metadata (used for search, rendering)

* for PXT/microbit
