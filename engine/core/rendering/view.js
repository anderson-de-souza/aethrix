import Polygon from '@geometry/polygon.js'

class View {
    
    style = {
        visible: true,
        color: 'white',
        filled: true,
        lineWidth: 1
    }

    constructor(shape = new Polygon(50, 4)) {
        this.shape = shape
    }

    draw(context) {

        if (this.style.visible) {

            if (this.style.filled) {

                context.fillStyle = this.style.color
                context.fill(this.shape.drawingPath)

            } else {

                context.strokeStyle = this.style.color
                context.lineWidth = this.style.lineWidth
                context.stroke(this.shape.drawingPath)
                
            }
        }

    }

}

export default View