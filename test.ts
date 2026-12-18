// Runs only when this extension is opened as a project.
// LED screen: X = no gamepad, dot = left stick, frame = any of the events below.
let lit = false

gamepad.onConnected(() => basic.clearScreen())
gamepad.onDisconnected(() => basic.showIcon(IconNames.No, 0))
gamepad.onButton(GamepadButton.A, GamepadButtonEvent.Pressed, () => { lit = true })
gamepad.onButton(GamepadButton.A, GamepadButtonEvent.Released, () => { lit = false })
basic.showIcon(IconNames.No, 0)

basic.forever(() => {
    if (gamepad.isConnected()) {
        basic.clearScreen()
        if (lit || gamepad.isPressed(GamepadButton.B) || gamepad.trigger(GamepadSide.Right) > 50) {
            for (let i = 0; i < 5; i++) {
                led.plotBrightness(i, 0, 60)
                led.plotBrightness(i, 4, 60)
                led.plotBrightness(0, i, 60)
                led.plotBrightness(4, i, 60)
            }
        }
        led.plot(
            Math.round(2 + gamepad.stick(GamepadSide.Left, GamepadAxis.X) / 50),
            Math.round(2 - gamepad.stick(GamepadSide.Left, GamepadAxis.Y) / 50)
        )
    }
    basic.pause(30)
})
