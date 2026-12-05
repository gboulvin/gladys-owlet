# Owlet

Owlet Smart Sock: heart rate, oxygen, movement and battery in Gladys.

## Installation

In Gladys, open **Integrations**, then the external integrations store. Search for **Owlet** and click **Install**. Wait for the container to start.

## Configuration

Open the **Configuration** tab and fill in the email and password of your Owlet Care app, and the region (**Europe** if your account was created in the European app, otherwise **World**). Use **Test the Owlet account** to check them. Owlet monitors have no local interface: the data goes through the Owlet cloud (cloud transport only), refreshed every minute by default. Your password is stored by Gladys and never written to the logs.

## Devices

Each sock of your account is found as one device with: heart rate, oxygen saturation, movement, sock battery and charging, sock connected (on the foot), and a **base station** switch you can use to turn the base on or off. Heart rate and oxygen are only published while the sock is on the foot.

## Scenes and dashboards

**Triggers**: _Owlet alert_ (high or low heart rate, low or critical oxygen, low battery, sock disconnected... with the variables `alert`, `heart_rate`, `oxygen`) and _Sock put on or taken off_. **Actions**: _Read the sock now_ (outputs heart rate, oxygen, battery, sock connected) and _Turn the base station on or off_. **Widget**: _Owlet sock_, with live heart rate, oxygen and battery, the sock and base state, and a refresh button; pick the sock in the widget settings.

## Help

This integration is not a medical device and must never replace direct supervision of your baby. A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-owlet/issues).
