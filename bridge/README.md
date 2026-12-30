# CookHub Pit Boss bridge

This optional service reads one supported grill. MEATER and FireBoard connect directly from CookHub. Neither needs Docker. The bridge has no route for changing temperatures or power, and it keeps no cook history.

## Choose the connection

Check the model against [pytboss](https://github.com/dknowles2/pytboss#supported-models). The unofficial library depends on your control board and firmware. Use only your own grill.

- On a home server, set PITBOSS_HOST to the grill's LAN address if the grill supports local HTTP. Some firmware has no HTTP service. This connection is unencrypted and belongs on a trusted private network.
- For a host away from the grill, set PITBOSS_ID to your grill's unique ID from the vendor app. This uses the vendor WebSocket relay. The model number and grill ID are different. The host needs outbound access to the vendor. Do not use an institutional host without permission.

## Install

Run from the bridge directory on a machine with Docker Compose. With the local configuration below, substitute the actual model and address first. For the relay configuration replace the PITBOSS_HOST line with PITBOSS_ID. Keep this file on the server.

```sh
umask 077
test ! -e .env && {
  printf 'COOKHUB_TOKEN=%s\n' "$(openssl rand -hex 32)" > .env
  printf 'PITBOSS_MODEL=YOUR_MODEL\nPITBOSS_HOST=YOUR_GRILL_LAN_ADDRESS\n' >> .env
}
```

Edit .env before running. Set only one connection method. If the grill requires a device password, add PITBOSS_PASSWORD locally. Never commit the file. Use a fresh random bridge token, distinct from any vendor credential.

```sh
docker compose up -d --build
docker compose logs --tail=30
```

Compose publishes only on 127.0.0.1 port 8077. Use a trusted private HTTPS reverse proxy you control to forward GET /v1/readings and the Authorization header to this address. Keep the service private. If you already use Tailscale Serve, one option for an unused Serve endpoint is `tailscale serve --bg http://127.0.0.1:8077`. The phone must have access to that same private network. Do not expose the grill itself or put the token in a URL.

In CookHub select **Pit Boss → Connect bridge**. Enter the HTTPS origin without a path, then the COOKHUB_TOKEN value from .env. The phone tests the connection before saving. The endpoint returns chamber and available probe readings. An off grill may return no readings. HTTP 401 means the bridge token was rejected. HTTP 503 means the bridge could not retrieve grill state. Verify model, device ID, power and connectivity. HTTP connections require firmware with local HTTP enabled.

## Testing

Run `python -m pip install pytboss==2026.12.1` in a Python 3.12 virtual environment. Run `python -m unittest -v` here. Tests use the vendor protocol library with locally generated frames and a loopback HTTP client. No physical grill is contacted.
