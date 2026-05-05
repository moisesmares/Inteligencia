# Laboratorio de Búsquedas en Grafos

Proyecto web estático para visualizar grafos y ejecutar algoritmos de búsqueda.

## Incluye

- Búsqueda en ancho
- Búsqueda en profundidad
- Escalada simple
- Escalada máxima pendiente
- Primero el mejor
- Grafo dirigido, no dirigido, horario y antihorario
- Arrastre de nodos
- Creación de aristas entre nodos
- Eliminación de aristas por doble clic
- Guardado en `localStorage`
- Importación y exportación a JSON
- Reacomodo automático de nodos
- Animación de la ruta encontrada

## Uso

1. Abre `index.html` en tu navegador.
2. Selecciona nodo inicio y meta.
3. Elige el tipo de grafo.
4. Ejecuta un algoritmo.
5. Usa el modo de edición para mover, conectar o eliminar.

## Nota académica

- **Escalada simple** toma el primer vecino que mejora la heurística.
- **Escalada máxima pendiente** revisa todos los vecinos y elige el que más mejora.
- **Primero el mejor** usa una frontera ordenada por heurística, sin costo acumulado.
