# Operación EcoRescate

Videojuego sobre el cuidado del ambiente en Ica, Perú, para estudiantes de primaria.

## Cómo entrar

- [Jugar en GitHub Pages](https://gabo1514.github.io/Ecorescate2/web/). También puedes abrir `web/index.html` directamente en el navegador.
- Pulsa **Probar sin registrarme** para conocer cualquiera de las seis misiones. La práctica usa los objetivos del primer nivel y el reloj no pone fin a la partida. Los intentos de práctica no cuentan para la nota, los premios ni el avance.
- En la web, selecciona **Soy Estudiante** y escribe tu DNI, nombre, grado y sección. Puedes recuperar tu progreso desde cualquier navegador con esos mismos datos. En modo local, el progreso se guarda en el navegador.
- En un equipo compartido, abre el botón de perfil y elige **Cerrar sesión** para cambiar de estudiante. Si juegas en un celular, gíralo a horizontal para ver los retos con más espacio.

## Las seis misiones

Cada misión tiene 12 niveles que se desbloquean en orden. Hay 72 niveles en total y puedes ganar hasta 216 estrellas, 36 por misión. En el menú pulsa **¡A jugar!** para abrir el mapa. Antes de jugar o reintentar, revisa los retos y los criterios de estrellas. La opción **Siguiente nivel** presenta los retos del nivel que se acaba de desbloquear. Desde el menú, **Continuar** abre el siguiente nivel disponible de la última misión que completaste o intentaste.

Usa **Pausar** o pulsa **P** o **Esc** para detener la partida. La barra superior también te lleva a **Niveles** o al **Menú principal**. Al terminar, verás cuánto lograste, una acción que puedes aplicar en la vida diaria y el próximo reto si lo desbloqueaste.

- **Limpieza Monstruosa.** Muévete con las flechas, WASD o un toque en el suelo. Recoge residuos y quédate quieto frente al tacho del primer residuo de tu mochila para depositarlo. En los retos por vueltas, lleva plástico, papel y metal para completar una vuelta. Si se llena la barra de invasión pierdes una vida. El Residuo Dorado da 25 puntos y activa un multiplicador. Puedes recoger Eco-Burbujas al pasar por ellas y también con clic o toque.
- **Guardián del Agua.** Cierra caños con fugas o desatendidos. Deja abiertos los que alguien está usando. Las fugas urgentes aparecen desde el nivel 5. Para que cuenten para ese reto, ciérralas con dos toques antes de que acabe el aviso de seis segundos.
- **Apaga y Ahorra.** Apaga equipos de aulas vacías y desconecta cargadores que están solos. Del nivel 1 al 4, los botones rojos señalan dónde tocar. Cuando veas el aviso de alto consumo, atiende ese equipo primero para sumar al reto.
- **Sembradores del Verde.** Usa **1** para sembrar, **2** para regar y **3** para limpiar. A partir del nivel 5, la regadera tiene tres cargas que se recuperan con el tiempo. Prioriza las parcelas agrietadas para que los cultivos lleguen a florecer.
- **Marea de Paracas.** Cambia de carril con las flechas arriba y abajo, W y S o tocando el agua. Recoge residuos, deja espacio a los lobos marinos y lleva la carga al punto verde. Los residuos cuentan para el objetivo cuando los entregas.
- **El baile del polen.** Repite las paradas con toques o con los números de las flores. Termina en otra flor de la misma especie que la primera. Pulsa R o **Ver ruta otra vez** para repasar. Desde el nivel 4, repasar consume tres segundos.

El **Desafío del Saber** aparece al superar los niveles 3, 6, 9, 10 y 12. Las preguntas tratan sobre el cuidado del ambiente y algunas se relacionan con Ica. Cada acierto da 30 puntos y 10 EcoMonedas. La explicación aparece después de responder.

## Poderes de las misiones

Prueba el poder al comenzar cada misión en el nivel 1. En los niveles siguientes, haz aciertos para cargarlo. Cuando el indicador diga **Listo**, pulsa **E** o toca **Activar poder**. La barra muestra lo que queda del efecto.

- **Imán reciclador.** Atrae los residuos cercanos y te permite correr más rápido.
- **Radar de fugas.** Señala qué caños desperdician agua y reduce la pérdida del tanque.
- **Escudo solar.** Pausa la pérdida de energía y resalta los equipos encendidos que puedes apagar.
- **Regadera de rocío.** Recarga la regadera, retrasa el secado de las parcelas y marca las plantas que necesitan agua.
- **Remo de marea.** Suaviza la corriente y te ayuda a cambiar de carril más rápido.
- **Sendero de polen.** Vuelve a mostrar el recorrido con el reloj detenido. En niveles avanzados, tú eliges la flor hermana al final.

## Progreso y premios

- **Mi Pasaporte de Ica.** Supera un nivel evaluado en cada misión para ganar su sello. Puedes usar los sellos para abrir los mapas de niveles.
- **Tienda del colegio.** Usa **Probar** para ver cualquier accesorio o color de polo en tu avatar. Después puedes **Canjear** con EcoMonedas o **Equipar** lo que ya tienes. Los accesorios aparecen en orden de precio.
- **Mis medallas.** Consulta la meta más cercana, el avance de cada medalla y los filtros **Ganadas** y **Por ganar**.
- **Cuadro del salón.** Consulta tu puesto por grado y sección. El orden usa primero las estrellas y después la suma de los mejores puntajes de cada nivel.
- **Nuestra ayuda a Ica.** Revisa los resultados simulados de tus seis misiones, lee una acción que puedes aplicar fuera del juego o vuelve a jugar desde la misma vista.

## Acceso docente con Supabase

Fuera del servidor local, **Soy Docente** usa el correo y la contraseña de una cuenta de Supabase Auth. La cuenta debe tener el atributo administrativo `rol: docente` en sus metadatos de aplicación. En la primera prueba, crea la cuenta en **Authentication → Users**, confirma el correo y copia el identificador del usuario. En el editor SQL, reemplaza el identificador del ejemplo por el de esa cuenta.

```sql
update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"rol":"docente"}'::jsonb
where id = '00000000-0000-0000-0000-000000000000';
```

### Aula sincronizada

Aplica en orden `supabase/01-aula-ecorescate.sql`, `supabase/02-identidad-alumno.sql`, `supabase/03-registro-directo.sql`, `supabase/04-dni-docente.sql`, `supabase/05-nombre-estudiante.sql` y `supabase/06-acceso-multinavegador.sql` en el editor SQL del proyecto Supabase. Los estudiantes se registran directamente en la web. El docente puede actualizar las partidas desde su panel. Para convertir un código anterior en enlace, agrega al final de la URL del juego el fragmento `#aula=` seguido del código original.

- Con una sola cuenta docente, el registro directo agrega al estudiante a su panel. Los enlaces existentes siguen disponibles para los perfiles creados previamente. Al primer ingreso se vincula el DNI y Supabase rechaza otro nombre para ese mismo número. La base conserva una huella del DNI para validar la identidad y guarda el número en una tabla privada. Dentro del sitio, solo el docente responsable puede consultarlo desde su panel. Los registros nuevos requieren nombre y apellido, con un máximo de 25 caracteres. Su progreso evaluado, estrellas, medallas, monedas y personalización se sincronizan al cambiar.
- El docente usa **Actualizar partidas del aula** y abre la ficha del alumno. La nota, el comentario y el estado archivado se guardan en Supabase.
- El cuadro del aula muestra puestos de compañeros sin publicar sus nombres. Los puntajes provienen de las partidas registradas por el juego. La nota docente se guarda por separado.
- Ante un fallo de red, conserva la pestaña y pulsa **Reintentar guardado**. Si otro equipo cambió el mismo perfil, el juego avisa y protege la revisión ya guardada.
- El registro directo permite volver a ingresar desde cualquier navegador con DNI, nombre, grado y sección. Quien conozca esos cuatro datos puede abrir el perfil. La sesión de juego usa una credencial aleatoria por navegador para guardar el progreso. Las partidas antiguas, datos de práctica y perfiles locales quedan fuera de la sincronización. Al cambiar de dispositivo, los perfiles creados previamente por el docente pueden volver a usar su enlace original. Si actualizas o cierras la pestaña, vuelve a iniciar sesión como docente.

## Portal docente local

El portal usa un servidor local para validar el usuario y la contraseña que configura el administrador del equipo. GitHub Pages ofrece la versión para jugar. Para usar el portal en un equipo de aula autorizado, el administrador debe ejecutar `servidor-docente.cjs` con Node.js y definir `ECORESCATE_DOCENTE_USUARIO` y `ECORESCATE_DOCENTE_CLAVE` en el entorno del proceso. La clave admite de 12 a 256 caracteres. `ECORESCATE_PUERTO` es opcional y el puerto predeterminado es 8080. Desde la carpeta raíz, ejecuta `node servidor-docente.cjs` y abre `http://127.0.0.1:8080/web/`.

El servidor acepta conexiones del mismo equipo. El progreso, las notas y los perfiles siguen en el almacenamiento del navegador y se asocian a la dirección que se abre. Si cambias de navegador, de equipo, de dominio o de puerto, verás los perfiles guardados en ese otro entorno. Para evaluación escolar, usa un equipo administrado por el colegio.

Pulsa **Docente** e ingresa las credenciales indicadas por el administrador. Al tercer intento fallido, espera 30 segundos. Para cambiar las credenciales, el administrador actualiza la configuración del servidor y lo reinicia. **Ver Juegos** abre el menú. **Cerrar sesión** limpia el panel y cierra el acceso a la ficha y a los reportes.

- **Nota del juego.** Va de 1 a 20 y se calcula al finalizar una partida a partir de los retos, aciertos, errores, tiempo y, cuando se presenta, el Desafío del Saber. Los niveles abandonados antes de terminar quedan fuera del cálculo.
- **Aprendizaje por misión.** Consulta cuántos estudiantes del grupo seleccionado jugaron y cuántos superaron un nivel. Abre **Qué observar en clase** para ver una conducta y una pregunta de conversación. Los indicadores de impacto corresponden a la simulación del juego.
- **Ficha y retroalimentación.** Abre una partida reciente para revisar el resultado, los retos logrados frente a sus metas y, cuando se responde el Desafío del Saber, la pregunta y las respuestas. Las partidas anteriores a esta mejora conservan sus resultados. Puedes guardar un comentario aunque todavía no asignes una nota. El estudiante ve el comentario al volver al menú con su perfil.
- **Nota docente.** Asigna un número entero de 1 a 20 para establecer la nota vigente. Mientras no exista una nota docente, se usa el promedio de las partidas evaluadas.
- **Filtros.** Los indicadores y las descargas siguen los filtros por grado, sección, búsqueda y estado de evaluación. Marca **Con partidas y sin nota docente** para ubicar las evaluaciones pendientes. Usa **Archivar perfil** desde la ficha y **Mostrar perfiles archivados** para encontrarlo y restaurarlo.
- **Descargar Excel.** Genera `ecorescate_reporte_docente_AAAA-MM-DD.xlsx` con las hojas Indicadores, Alumnos y Partidas. La hoja Partidas incluye los retos y las respuestas disponibles.
- **Exportar CSV.** Genera `ecorescate_resumen_docente_AAAA-MM-DD.csv`, con una fila por alumno del filtro actual. Las fechas del panel y los reportes se muestran en hora de Lima.

## Versión Java

La edición de escritorio se encuentra en `EcoRescate_Optimizado`. Se puede abrir con `java -jar EcoRescate_Optimizado/EcoRescate.jar`.
