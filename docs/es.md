# Owlet

Calcetín Owlet: frecuencia cardíaca, oxígeno, movimiento y batería en Gladys.

## Instalación

En Gladys, abra **Integraciones** y luego la tienda de integraciones externas. Busque **Owlet** y haga clic en **Instalar**. Espere a que arranque el contenedor.

## Configuración

Abra la pestaña **Configuración** e introduzca el correo y la contraseña de su app Owlet Care, y la región (**Europa** si su cuenta se creó en la app europea; si no, **Mundo**). El botón **Probar la cuenta Owlet** comprueba los datos. Los monitores Owlet no tienen interfaz local: los datos pasan por la nube de Owlet (solo transporte cloud) y se actualizan cada minuto por defecto. Gladys guarda su contraseña y nunca la escribe en los registros.

## Dispositivos

Cada calcetín de su cuenta aparece como un dispositivo con: frecuencia cardíaca, saturación de oxígeno, movimiento, batería y carga del calcetín, calcetín conectado (en el pie) y un interruptor **base** para encender o apagar la base. La frecuencia cardíaca y el oxígeno solo se publican mientras el calcetín está puesto.

## Escenas y paneles

**Disparadores**: _Alerta de Owlet_ (frecuencia cardíaca alta o baja, oxígeno bajo o crítico, batería baja, calcetín desconectado... con las variables `alert`, `heart_rate`, `oxygen`) y _Calcetín puesto o quitado_. **Acciones**: _Leer el calcetín ahora_ (salidas: frecuencia cardíaca, oxígeno, batería, calcetín conectado) y _Encender o apagar la base_. **Widget**: _Calcetín Owlet_, con frecuencia cardíaca, oxígeno y batería en vivo, el estado del calcetín y de la base, y un botón de actualizar; elija el calcetín en los ajustes del widget.

## Ayuda

Esta integración no es un producto sanitario y nunca sustituye la vigilancia directa de su bebé. ¿Una pregunta o un problema? Pregunte en el [foro de la comunidad de Gladys](https://community.gladysassistant.com) o abra un issue en el [repositorio de GitHub](https://github.com/gboulvin/gladys-owlet/issues).
