<img src="assets/icon.svg" width="64" height="64" alt="">

# DisplayServersAsChannels for Vencord

A Vencord user plugin inspired by [DevilBro’s BetterDiscord plugin](https://github.com/mwittrien/BetterDiscordAddons/tree/master/Plugins/DisplayServersAsChannels). It expands the server rail into named rows while keeping Discord’s own server controls, folder order, unread indicators and context menus. Drag the original icons to reorder servers.

## Install in Vesktop

1. If this is a fresh checkout, install Git, Node.js and pnpm, then run `./build.sh`. The script downloads a pinned Vencord revision into `.build`, type-checks it and creates `dist`.
2. In **User Settings → Vesktop Settings → Open Developer Settings**, choose **Change** under **Vencord Location**. Select this project’s `dist` directory and restart Vesktop.
3. In **Vencord → Plugins**, enable **DisplayServersAsChannels**. Use its gear button to change the defaults below.

| Setting | Default |
| --- | --- |
| Server list width | 240 px |
| Row height | 32 px |
| Server icons | On |
| Server badges | On |

Verified, partner and boost badges use compact symbols (✓, ∞, ♦). Discord supplies the labels for special buttons. Long names are truncated, and native tooltips remain available on icons.

## Maintenance

The custom build has the Vencord updater disabled to prevent replacing the plugin. To update Vencord, change the pinned revision in `build.sh`, rerun it and restart Vesktop. Discord layout changes may also require selector updates in the plugin. To return to the bundled Vencord, select **Reset** under **Vencord Location** and restart.

If you already maintain a custom Vencord build, copy only `index.ts` and `style.css` to `src/userplugins/displayServersAsChannels/` in that checkout and rebuild it to keep your other user plugins.
