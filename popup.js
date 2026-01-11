document.addEventListener('DOMContentLoaded', () => {
    const searchInput = document.getElementById('search-input');
    const treeContainer = document.getElementById('bookmark-tree');

    // Load initial bookmarks
    loadBookmarks();

    // Event Listeners
    searchInput.addEventListener('input', handleSearch);

    // Initial Load
    function loadBookmarks() {
        chrome.bookmarks.getTree((bookmarkTreeNodes) => {
            treeContainer.innerHTML = ''; // Clear existing

            // The root node (id: 0) usually has children: "Bookmarks Bar", "Other Bookmarks", "Mobile Bookmarks"
            // The user wants to see the CONTENTS of these directly, not the container folders.
            const systemRoots = bookmarkTreeNodes[0].children;

            systemRoots.forEach(systemRoot => {
                if (systemRoot.children) {
                    systemRoot.children.forEach(child => {
                        treeContainer.appendChild(renderNode(child));
                    });
                }
            });
        });
    }

    // Recursive Rendering
    function renderNode(node) {
        const li = document.createElement('li');
        li.className = 'node';

        // Container for the content of this node
        const contentDiv = document.createElement('div');
        contentDiv.className = 'node-content';

        // Determine if folder or bookmark
        const isFolder = !node.url;

        // Icons
        const iconDiv = document.createElement('div');
        iconDiv.className = 'icon';

        if (isFolder) {
            li.classList.add('folder');

            // Arrow
            const arrowSVG = document.createElementNS("http://www.w3.org/2000/svg", "svg");
            arrowSVG.setAttribute('class', 'arrow-icon');
            arrowSVG.setAttribute('viewBox', '0 0 24 24');
            arrowSVG.setAttribute('fill', 'none');
            arrowSVG.setAttribute('stroke', 'currentColor');
            arrowSVG.setAttribute('stroke-width', '2');
            arrowSVG.setAttribute('stroke-linecap', 'round');
            arrowSVG.setAttribute('stroke-linejoin', 'round');
            const polyline = document.createElementNS("http://www.w3.org/2000/svg", "polyline");
            polyline.setAttribute('points', '9 18 15 12 9 6');
            arrowSVG.appendChild(polyline);
            iconDiv.appendChild(arrowSVG);

            // Folder Icon
            const folderSVG = document.createElementNS("http://www.w3.org/2000/svg", "svg");
            folderSVG.setAttribute('class', 'icon folder-icon');
            folderSVG.setAttribute('viewBox', '0 0 24 24');
            folderSVG.setAttribute('fill', 'currentColor'); // Fill ensures color applies
            const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
            // Simple folder shape
            path.setAttribute('d', 'M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z');
            folderSVG.appendChild(path);

            // We append the arrow AND the folder icon for folders
            // Let's restructure: Arrow first, then Folder icon
            contentDiv.appendChild(iconDiv); // This holds the arrow

            const folderIconDiv = document.createElement('div');
            folderIconDiv.className = 'icon';
            folderIconDiv.appendChild(folderSVG);
            contentDiv.appendChild(folderIconDiv);

        } else {
            li.classList.add('bookmark');
            // Favicon
            const img = document.createElement('img');
            img.className = 'icon favicon';
            // Use Chrome's favicon cache
            const url = new URL(chrome.runtime.getURL("/_favicon/"));
            url.searchParams.set("pageUrl", node.url);
            url.searchParams.set("size", "32");
            img.src = url.toString();
            contentDiv.appendChild(img);
        }

        // Label
        const label = document.createElement('span');
        label.className = 'label';
        label.textContent = node.title || (isFolder ? "Unnamed Folder" : node.url);
        contentDiv.appendChild(label);

        li.appendChild(contentDiv);

        // Children (if folder)
        if (isFolder && node.children && node.children.length > 0) {
            const ul = document.createElement('ul');
            ul.className = 'folder-ul';

            node.children.forEach(child => {
                ul.appendChild(renderNode(child));
            });
            li.appendChild(ul);

            // Toggle click
            contentDiv.addEventListener('click', (e) => {
                e.preventDefault();
                li.classList.toggle('folder-open');
                ul.classList.toggle('open');
            });
        } else if (!isFolder) {
            // Open link on click
            contentDiv.addEventListener('click', () => {
                chrome.tabs.create({ url: node.url });
            });
        }

        return li;
    }

    // Search Logic
    function handleSearch(e) {
        const query = e.target.value.toLowerCase();
        const allNodes = document.querySelectorAll('.node');

        if (!query) {
            // Reset: Collapse all but top level or restore initial state if needed
            // For simplicity, we just remove 'hidden' class and collapse search expansions
            allNodes.forEach(n => {
                n.style.display = '';
                n.classList.remove('force-open');
                // Optional: Collapse all folders again? Or leave as is.
                // Let's just reset visibility:
            });
            // Re-close folders that weren't manually opened? 
            // Better: just stop filtering.
            return;
        }

        allNodes.forEach(node => {
            // Find the label text directly inside this node's content div
            const label = node.querySelector('.node-content .label').textContent.toLowerCase();
            // Check content. For folders we might want to check children, 
            // but simple version: check if self matches
            // If it's a bookmark and it matches: show it, and show all parents.

            // Better approach for tree search:
            // 1. Mark all as hidden initially?
            // node.style.display = 'none';
        });

        // A more robust tree filtering approach:
        // Traverse DOM tree. If a child matches, show it AND show parent.

        // Let's do a bottom-up text check or recursive check.
        // Actually, easiest is:
        // 1. Hide everything.
        // 2. Iterate all *leaf* nodes (bookmarks).
        // 3. If match, show it, and walk up DOM to show all parents.

        // Hide all lists and nodes first
        const allUls = document.querySelectorAll('.folder-ul');
        allUls.forEach(ul => ul.classList.remove('open')); // Collapse all

        allNodes.forEach(n => n.style.display = 'none');

        // Find matches
        const bookmarks = document.querySelectorAll('.bookmark');
        const folders = document.querySelectorAll('.folder');

        let hasResults = false;

        // Check bookmarks
        bookmarks.forEach(bk => {
            const text = bk.querySelector('.label').textContent.toLowerCase();
            // Could also search URL if we stored it in dataset
            if (text.includes(query)) {
                showNodeAndParents(bk);
                hasResults = true;
            }
        });

        // Check folders (if folder name matches, show folder and maybe immediate children?)
        folders.forEach(fd => {
            const text = fd.querySelector('.label').textContent.toLowerCase();
            if (text.includes(query)) {
                showNodeAndParents(fd);
                // Optional: Show children of matched folder?
                fd.style.display = 'block';
                hasResults = true;
            }
        });

        if (!hasResults) {
            // Maybe show "No results"
        }
    }

    function showNodeAndParents(node) {
        node.style.display = 'block';
        let parent = node.parentElement; // This is a UL or the root Container

        while (parent && parent.id !== 'bookmark-tree') {
            if (parent.tagName === 'UL') {
                parent.classList.add('open');
                // The parent IS a UL, it belongs to a LI (the folder node)
                // The LI is the grandParent
                const granParentLi = parent.parentElement;
                if (granParentLi && granParentLi.classList.contains('node')) {
                    granParentLi.style.display = 'block';
                    granParentLi.classList.add('folder-open'); // Rotates arrow
                }
            }
            parent = parent.parentElement;
        }
    }

    // Auto-update on changes
    chrome.bookmarks.onCreated.addListener(loadBookmarks);
    chrome.bookmarks.onRemoved.addListener(loadBookmarks);
    chrome.bookmarks.onChanged.addListener(loadBookmarks);
    chrome.bookmarks.onMoved.addListener(loadBookmarks);
});
