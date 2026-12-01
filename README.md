# Packet Routing Visualizer

An interactive network simulator for exploring shortest-path routing. Build a topology, change link costs or node availability, and watch packets travel through the network using Dijkstra's algorithm.

## Controls

- Choose a preset topology: Mesh Network, Ring / Star Hybrid, or Campus LAN.
- Select the source and destination, then choose **Send packet** or **Send burst**.
- Adjust playback speed with the slider.
- In **Inspect** mode, click a node to toggle it online or offline. Click a link to edit its cost, disable it, or remove it.
- In **Add link** mode, click two nodes to connect them. In **Remove link** mode, click a link to delete it.
- Use **Reset** to restore the selected preset.

Link costs are measured in milliseconds. The routing table shows the forwarding decisions for the selected source-to-destination route.

## Hosting

The project uses plain HTML, CSS, and JavaScript. Open `index.html` locally, or upload all four project files to a GitHub repository and enable **GitHub Pages** from the repository's Pages settings. No build step or backend is required.
