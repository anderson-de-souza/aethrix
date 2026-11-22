import KeyboardInputHandler from '@event/keyboardinputhandler.js'
import MouseInputHandler from '@event/mouseinputhandler.js'

class Aethrix {

    constructor({
        keyMapping = {},
        eventMapping = {},
        mouseTarget = window
    } = {}) {
        
        this.keyboardInputHandler = new KeyboardInputHandler({ ...keyMapping })
        this.keyboardInputHandler.register()
        
        this.mouseTarget = mouseTarget
        this.mouseInputHandler = new MouseInputHandler({ ...eventMapping })
        this.mouseInputHandler.register(this.mouseTarget)
        
    }
    
    mapKey(key, action) {
        this.keyboardInputHandler.keyMapping[key] = action
        return this
    }

    mapKeys(mapping) {
        Object.assign(this.keyboardInputHandler.keyMapping, mapping)
        return this
    }

    unmapKey(key) {
        delete this.keyboardInputHandler.keyMapping[key]
        return this
    }

    mapEvent(event, action) {
        this.mouseInputHandler.eventMapping[event] = action
        return this
    }

    mapEvents(mapping) {
        Object.assign(this.mouseInputHandler.eventMapping, mapping)
        return this
    }

    unmapEvent(event) {
        delete this.mouseInputHandler.eventMapping[event]
        return this
    }

    clearKeyMapping() {
        for (const key of Object.keys(this.keyboardInputHandler.keyMapping)) {
            delete this.keyboardInputHandler.keyMapping[key]
        }

        return this
    }

    clearEventMapping() {
        for (const event of Object.keys(this.mouseInputHandler.eventMapping)) {
            delete this.mouseInputHandler.eventMapping[event]
        }

        return this
    }

    destroy() {
        this.keyboardInputHandler?.unregister()
        this.keyboardInputHandler = null
        this.mouseInputHandler?.unregister(this.mouseTarget)
        this.mouseInputHandler = null
    }
    
}

export default Aethrix