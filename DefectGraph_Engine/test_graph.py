import json
from app.graph.builder import DefectGraph

def main():
    # Initialize the graph
    graph = DefectGraph()
    print("Graph initialized.")

    # Manually add one page
    page_url = "https://example.com"
    page_title = "Example Page"
    graph.add_page(page_url, page_title)
    print(f"Added page: {page_url}")

    # Manually add one defect
    defect_msg = "404 Error"
    severity = "high"
    graph.add_defect(page_url, defect_msg, severity)
    print(f"Added defect: {defect_msg} linked to {page_url}")

    # Print total number of nodes and edges
    print(f"Total Nodes: {graph.G.number_of_nodes()}")
    print(f"Total Edges: {graph.G.number_of_edges()}")

    # Print JSON output
    json_output = graph.export_to_json()
    print("\nJSON Output:")
    print(json.dumps(json_output, indent=2))

if __name__ == "__main__":
    main()
