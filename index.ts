// SPDX-License-Identifier: GPL-3.0-or-later
import "./style.css";

import { definePluginSettings } from "@api/Settings";
import { hasGuildFeature } from "@utils/discord";
import definePlugin, { OptionType } from "@utils/types";
import { ChannelStore, GuildStore, UserGuildSettingsStore, UserStore } from "@webpack/common";

const settings = definePluginSettings({
    showGuildIcon: {
        type: OptionType.BOOLEAN,
        description: "Show server icons",
        default: true,
        onChange: schedule
    },
    showGuildBadge: {
        type: OptionType.BOOLEAN,
        description: "Show verified, partner and boost badges",
        default: true,
        onChange: schedule
    },
    serverListWidth: {
        type: OptionType.NUMBER,
        description: "Server list width in pixels",
        default: 240,
        min: 45,
        onChange: schedule
    },
    serverElementHeight: {
        type: OptionType.NUMBER,
        description: "Row height in pixels",
        default: 32,
        min: 16,
        onChange: schedule
    }
});

const itemSelector = '[data-list-item-id^="guildsnav___"], [role="treeitem"], [class*="guildsError_"]';
const rowSelector = '[class^="listItem_"], [class*=" listItem_"]';
let rail: HTMLElement | null = null;
let frame = 0;

function decorate(row: HTMLElement, item: HTMLElement) {
    const key = item.dataset.listItemId ?? "";
    const id = key.match(/(?:^|___)(?:guild-)?(\d+)$/)?.[1];
    const folder = item.getAttribute("aria-owns")?.startsWith("folder-items-");
    const guild = id && !folder ? GuildStore.getGuild(id) : undefined;
    const channel = id && !folder && !guild ? ChannelStore.getChannel(id) : undefined;
    const recipient = channel?.getRecipientId();
    const user = recipient && UserStore.getUser(recipient);
    const name = row.closest("[data-guilds-bar-home]") ? "Home" : guild?.name || row.querySelector<HTMLElement>("[data-dnd-name]")?.dataset.dndName
        || channel?.name || (user && (user.globalName || user.username)) || item.getAttribute("aria-label");

    if (!name) return clearRow(row);
    row.dataset.dsacName = name;
    row.toggleAttribute("data-dsac-muted", guild ? UserGuildSettingsStore.isMuted(guild.id)
        : !!channel && UserGuildSettingsStore.isChannelMuted(null, channel.id));
    row.toggleAttribute("data-dsac-hide", !!guild && !settings.store.showGuildIcon);

    let badge = "";
    if (guild && settings.store.showGuildBadge) {
        if (hasGuildFeature(guild, "VERIFIED")) badge = "✓";
        else if (hasGuildFeature(guild, "PARTNERED")) badge = "∞";
        else if (guild.premiumTier) badge = "♦";
    }
    if (badge) row.dataset.dsacBadge = badge;
    else delete row.dataset.dsacBadge;
}

function clearRow(row: HTMLElement) {
    delete row.dataset.dsacName;
    delete row.dataset.dsacBadge;
    delete row.dataset.dsacMuted;
    delete row.dataset.dsacHide;
}

function refresh() {
    frame = 0;
    if (!rail) return;
    const root = rail.parentElement!;
    root.style.setProperty("--dsac-width", Math.max(45, settings.store.serverListWidth ?? 240) + "px");
    root.style.setProperty("--dsac-height", Math.max(16, settings.store.serverElementHeight ?? 32) + "px");
    for (const row of rail.querySelectorAll<HTMLElement>(rowSelector)) {
        const item = row.querySelector<HTMLElement>(itemSelector);
        if (item) decorate(row, item);
        else clearRow(row);
    }
}

function schedule() {
    if (rail && !frame) frame = requestAnimationFrame(refresh);
}

// Discord's native hit target is often inside a masked SVG foreignObject.
function forward(event: MouseEvent) {
    if (!(event.target instanceof Element)) return;
    const row = event.target.closest<HTMLElement>("[data-dsac-name]");
    const item = row?.querySelector<HTMLElement>(itemSelector);
    if (!item || item.contains(event.target) || event.target.closest("button, a")) return;
    event.preventDefault();
    event.stopPropagation();
    item.dispatchEvent(new MouseEvent(event.type, event));
}

const events = ["click", "auxclick", "contextmenu"] as const;
const rowsObserver = new MutationObserver(schedule);
const appObserver = new MutationObserver(connect);

function disconnect() {
    rowsObserver.disconnect();
    if (!rail) return;
    for (const type of events) rail.removeEventListener(type, forward);
    rail.querySelectorAll<HTMLElement>("[data-dsac-name]").forEach(clearRow);
    rail.parentElement?.style.removeProperty("--dsac-width");
    rail.parentElement?.style.removeProperty("--dsac-height");
    rail.classList.remove("vc-dsac");
    rail = null;
}

function connect() {
    if (rail?.isConnected) return;
    disconnect();
    rail = document.querySelector('nav[class*="guilds_"], nav:has([data-guilds-bar-home])');
    if (!rail) return;
    rail.classList.add("vc-dsac");
    for (const type of events) rail.addEventListener(type, forward);
    rowsObserver.observe(rail, {
        subtree: true,
        childList: true,
        attributeFilter: ["aria-label", "aria-owns", "data-dnd-name", "data-list-item-id"]
    });
    schedule();
}

export default definePlugin({
    name: "DisplayServersAsChannels",
    description: "Displays servers and folders as named rows in the server sidebar.",
    authors: [{ name: "Fredrik Storm", id: 0n }],
    settings,

    start() {
        appObserver.observe(document.body, { childList: true, subtree: true });
        GuildStore.addChangeListener(schedule);
        UserGuildSettingsStore.addChangeListener(schedule);
        connect();
    },

    stop() {
        appObserver.disconnect();
        GuildStore.removeChangeListener(schedule);
        UserGuildSettingsStore.removeChangeListener(schedule);
        disconnect();
        cancelAnimationFrame(frame);
        frame = 0;
    }
});
