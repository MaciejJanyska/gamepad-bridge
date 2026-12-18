// The frame format is described in docs/protocol.md of the main project.

/** Values are the bit numbers from the protocol. Bit 9 (Menu) is reserved by the app. */
enum GamepadButton {
    //% block="A"
    A = 0,
    //% block="B"
    B = 1,
    //% block="X"
    X = 2,
    //% block="Y"
    Y = 3,
    //% block="LB"
    LB = 4,
    //% block="RB"
    RB = 5,
    //% block="LT"
    LT = 6,
    //% block="RT"
    RT = 7,
    //% block="View"
    View = 8,
    //% block="L3"
    L3 = 10,
    //% block="R3"
    R3 = 11,
    //% block="↑"
    Up = 12,
    //% block="↓"
    Down = 13,
    //% block="←"
    Left = 14,
    //% block="→"
    Right = 15
}

enum GamepadButtonEvent {
    //% block="pressed"
    Pressed = 0,
    //% block="released"
    Released = 1
}

enum GamepadSide {
    //% block="left"
    Left = 0,
    //% block="right"
    Right = 1
}

enum GamepadAxis {
    //% block="X"
    X = 0,
    //% block="Y"
    Y = 1
}

/**
 * Xbox gamepad received over Bluetooth
 */
//% color=#1565ff icon="\uf11b" weight=95
//% block="Gamepad"
//% groups=['Connection', 'Buttons', 'Sticks and triggers']
namespace gamepad {
    const FRAME_START = 0xA5
    const FRAME_VERSION = 1
    const FRAME_LENGTH = 11
    const TIMEOUT_MS = 500

    // Event sources. Button events use value = button + 1, because 0 means "any value".
    const CONNECTION_EVENT = 9510
    const PRESSED_EVENT = 9511
    const RELEASED_EVENT = 9512
    const CONNECTED = 1
    const DISCONNECTED = 2

    const frame = pins.createBuffer(FRAME_LENGTH)
    let received = 0 // bytes collected in `frame`
    let linked = false // a Bluetooth device is connected
    let active = false // valid frames are arriving
    let lastFrameAt = 0

    let buttons = 0
    const sticks = [0, 0, 0, 0] // left X, left Y, right X, right Y
    const triggers = [0, 0]

    /**
     * Run code when the gamepad starts sending data.
     */
    //% blockId=gamepad_bridge_on_connected block="on gamepad connected"
    //% group="Connection" weight=100
    export function onConnected(handler: () => void) {
        control.onEvent(CONNECTION_EVENT, CONNECTED, handler)
    }

    /**
     * Run code when the gamepad stops sending data. Stop your vehicle here.
     */
    //% blockId=gamepad_bridge_on_disconnected block="on gamepad disconnected"
    //% group="Connection" weight=90
    export function onDisconnected(handler: () => void) {
        control.onEvent(CONNECTION_EVENT, DISCONNECTED, handler)
    }

    /**
     * Check whether the gamepad is sending data.
     */
    //% blockId=gamepad_bridge_is_connected block="gamepad connected?"
    //% group="Connection" weight=80
    export function isConnected(): boolean {
        return active
    }

    /**
     * Run code when a gamepad button is pressed or released.
     * @param button the button
     * @param event pressed or released
     */
    //% blockId=gamepad_bridge_on_button block="on button $button $event"
    //% group="Buttons" weight=100
    export function onButton(button: GamepadButton, event: GamepadButtonEvent, handler: () => void) {
        control.onEvent(event == GamepadButtonEvent.Pressed ? PRESSED_EVENT : RELEASED_EVENT, button + 1, handler)
    }

    /**
     * Check whether a gamepad button is pressed now.
     * @param button the button
     */
    //% blockId=gamepad_bridge_is_pressed block="button $button is pressed"
    //% group="Buttons" weight=90
    export function isPressed(button: GamepadButton): boolean {
        return (buttons & (1 << button)) != 0
    }

    /**
     * Stick position from -100 to 100. Right and up are positive, 0 is the centre.
     * @param side left or right stick
     * @param axis X or Y
     */
    //% blockId=gamepad_bridge_stick block="$side stick $axis"
    //% group="Sticks and triggers" weight=100
    export function stick(side: GamepadSide, axis: GamepadAxis): number {
        return sticks[2 * side + axis]
    }

    /**
     * Trigger position from 0 (released) to 100 (fully pressed).
     * @param side left or right trigger
     */
    //% blockId=gamepad_bridge_trigger block="$side trigger"
    //% group="Sticks and triggers" weight=90
    export function trigger(side: GamepadSide): number {
        return triggers[side]
    }

    // The simulator has no Bluetooth UART, so there it runs this body instead.
    //% shim=bluetooth::uartReadBuffer
    function readUart(): Buffer {
        return pins.createBuffer(0)
    }

    function disconnect() {
        received = 0
        if (!active) return
        active = false
        buttons = 0
        for (let i = 0; i < sticks.length; i++) sticks[i] = 0
        for (let i = 0; i < triggers.length; i++) triggers[i] = 0
        control.raiseEvent(CONNECTION_EVENT, DISCONNECTED)
    }

    function isFrameValid(): boolean {
        let sum = 0
        for (let i = 0; i < FRAME_LENGTH - 1; i++) sum = sum ^ frame[i]
        return frame[1] == FRAME_VERSION && sum == frame[FRAME_LENGTH - 1]
    }

    function receiveByte(value: number) {
        if (received == 0 && value != FRAME_START) return
        frame[received] = value
        received += 1
        if (received < FRAME_LENGTH) return

        if (isFrameValid()) {
            received = 0
            applyFrame()
            return
        }
        // The next frame may have started inside the broken one.
        let start = 1
        while (start < FRAME_LENGTH && frame[start] != FRAME_START) start += 1
        received = FRAME_LENGTH - start
        for (let i = 0; i < received; i++) frame[i] = frame[start + i]
    }

    function applyFrame() {
        const previous = buttons
        buttons = frame[2] | (frame[3] << 8)
        for (let i = 0; i < sticks.length; i++) sticks[i] = frame.getNumber(NumberFormat.Int8LE, 4 + i)
        triggers[0] = frame[8]
        triggers[1] = frame[9]
        lastFrameAt = input.runningTime()

        // Events come last, so that their handlers already see the new values.
        if (!active) {
            active = true
            control.raiseEvent(CONNECTION_EVENT, CONNECTED)
        }
        const changed = previous ^ buttons
        if (changed == 0) return
        for (let button = 0; button < 16; button++) {
            const bit = 1 << button
            if (changed & bit) control.raiseEvent(buttons & bit ? PRESSED_EVENT : RELEASED_EVENT, button + 1)
        }
    }

    function poll() {
        if (linked) {
            const bytes = readUart()
            for (let i = 0; i < bytes.length; i++) receiveByte(bytes[i])
        }
        if (active && input.runningTime() - lastFrameAt >= TIMEOUT_MS) disconnect()
    }

    bluetooth.onBluetoothConnected(function () {
        linked = true
    })
    bluetooth.onBluetoothDisconnected(function () {
        linked = false
        readUart() // drop leftovers, so they do not look like a new connection
        disconnect()
    })
    bluetooth.startUartService()
    control.inBackground(function () {
        while (true) {
            poll()
            basic.pause(10)
        }
    })
}
