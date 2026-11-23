import View from '@rendering/view.js'

class ViewRenderer {

    constructor(context) {
        this.context = context
        this.viewMap = new Map()
        this.clearFrame = true
    }
    
    addView(view) {
        this.viewMap.set(view.shape.id, view)
    }
    
    removeView(view) {
        this.viewMap.delete(view.shape.id)
    }
    
    run() {

        if (this.clearFrame) {
            this.clearContext()
        }

        for (let view of this.viewMap.values()) {
            view.draw(this.context)
        }

    }

    clearContext() {
        
        let width = this.context.canvas.width
        let height = this.context.canvas.height
        
        this.context.clearRect(0, 0, width, height)
        
    }
    
}

export default ViewRenderer
