import networkx as nx
from networkx.readwrite import json_graph

class DefectGraph:
    def __init__(self):
        """Initialize an empty Directed Graph."""
        self.G = nx.DiGraph()

    def add_page(self, url: str, title: str):
        """Add a node with type='page'."""
        self.G.add_node(url, title=title, type="page")

    def add_defect(self, url: str, error_msg: str, severity: str = "medium"):
        """
        Add a node for the defect (if it doesn't exist) with type='bug'.
        Add an edge from the URL to the Defect (Relationship: HAS_DEFECT).
        """
        # Add defect node if it doesn't exist
        # Using error_msg as the unique identifier for the defect node
        if not self.G.has_node(error_msg):
            self.G.add_node(error_msg, severity=severity, type="bug")
        
        # Add edge from page URL to defect
        # Ensure the page node exists (optional safety, or assume it's added)
        if not self.G.has_node(url):
            # Fallback if page wasn't explicitly added before defect found
            self.G.add_node(url, type="page")
            
        self.G.add_edge(url, error_msg, relationship="HAS_DEFECT")

    def add_link(self, source_url: str, target_url: str):
        """Adds a discovered link as a secondary node connected to the source."""
        if target_url not in self.G:
            # Create a 'link' type node. Distinct from 'page' or 'defect'.
            self.G.add_node(target_url, type="link", title="Linked Page", severity="neutral")
        
        # Create a directional edge
        self.G.add_edge(source_url, target_url, relation="LINKS_TO")

    def export_to_json(self):
        """Return the graph data using json_graph.node_link_data(self.G)."""
        return json_graph.node_link_data(self.G)
