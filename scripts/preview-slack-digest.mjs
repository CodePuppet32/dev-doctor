#!/usr/bin/env node

const sample = {
  text: "Pilot Team setup health: 82/100. 1/3 projects have recent failures.",
  blocks: [
    {
      type: "section",
      text: {
        type: "mrkdwn",
        text: "*DevDoctor setup digest*\nPilot Team setup health: 82/100. 1/3 projects have recent failures.",
      },
    },
    {
      type: "section",
      text: {
        type: "mrkdwn",
        text: "*Top recurring failures*\n- api: node.version (4) - Node version does not match project policy",
      },
    },
    {
      type: "section",
      text: {
        type: "mrkdwn",
        text: "Privacy: aggregate setup health only. No developer names, machine identifiers, raw evidence, env values, tokens, or DSNs are included.",
      },
    },
  ],
};

console.log(JSON.stringify(sample, null, 2));
