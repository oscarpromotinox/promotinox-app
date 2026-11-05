const ESCALA = ['Excelente', 'Buena', 'Regular', 'Mala']

export interface Pregunta {
  id: string
  texto: string
  opciones: string[]
}

// Cada id corresponde a una columna de la tabla encuestas
export const PREGUNTAS: Pregunta[] = [
  {
    id: 'calidad_producto',
    texto: '¿Cómo califica la calidad de fabricación y acabado del producto?',
    opciones: ESCALA,
  },
  {
    id: 'coincide_cotizado',
    texto: '¿Lo que recibió coincide con lo que se le cotizó?',
    opciones: ['Sí', 'Parcialmente', 'No'],
  },
  {
    id: 'entrega_a_tiempo',
    texto: '¿Se entregó en la fecha acordada?',
    opciones: ['Sí', 'Con poco retraso', 'Con mucho retraso'],
  },
  {
    id: 'calidad_instalacion',
    texto: '¿Cómo califica la calidad de la instalación?',
    opciones: [...ESCALA, 'No aplica'],
  },
  {
    id: 'atencion_instaladores',
    texto: '¿Cómo califica la atención y el trato del personal que instaló en su sitio?',
    opciones: [...ESCALA, 'No aplica'],
  },
  {
    id: 'limpieza_area',
    texto: '¿El personal de instalación dejó limpia el área de trabajo?',
    opciones: ['Sí', 'No', 'No aplica'],
  },
  {
    id: 'atencion_vendedor',
    texto: '¿Cómo califica la atención de su asesor de ventas?',
    opciones: ESCALA,
  },
  {
    id: 'claridad_info',
    texto: '¿La información y la cotización que recibió fueron claras?',
    opciones: ['Sí', 'Más o menos', 'No'],
  },
]

export const PREGUNTA_RECOMENDACION = 'Del 0 al 10, ¿qué tan probable es que recomiende a Promotinox?'
export const PREGUNTA_COMENTARIOS = 'Comentarios o sugerencias (opcional)'
