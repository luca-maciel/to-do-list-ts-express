window.addEventListener('DOMContentLoaded', function () {

    let checkboxes = document.getElementsByClassName('task_checkbox');
    for (let checkbox of checkboxes) {
        checkbox.addEventListener("click", (event: any) => {
        let checkboxIndex:number = parseInt(checkbox.id.split('-')[1]);
            if (event.target.checked) {
                document.getElementsByClassName("task_item")[checkboxIndex].classList.add("checked");
                document.getElementsByClassName("taskStatus")[checkboxIndex].classList.add("feito");
                document.getElementsByClassName("taskStatus")[checkboxIndex].innerHTML="Concluído";
            }
            else {
                document.getElementsByClassName("task_item")[checkboxIndex].classList.remove("checked");
                document.getElementsByClassName("taskStatus")[checkboxIndex].classList.remove("feito");
                document.getElementsByClassName("taskStatus")[checkboxIndex].innerHTML="Pendente";
            }
        })
    }

    function checkTask(element:any){
        if (element.checked){
            console.log(document.getElementsByClassName("task_item")[element.id.split('-')[1]])
        }
    };

    const taskList = document.querySelector('.task_list');
    if (!taskList)
        return;
    let draggedItem: HTMLElement | null = null; // mouse-dragged item
    let touchDraggingItem: HTMLElement | null = null; // touch-dragged item
    let placeholder: HTMLElement | null = null;
    const updateIds = () => {
        const items = taskList.querySelectorAll<HTMLElement>('.task_item');
        items.forEach((item, index) => {
            item.id = `task-${index}`;
            const checkbox = item.querySelector<HTMLInputElement>('.task_checkbox');
            if (checkbox) {
                checkbox.id = `taskStatusCheck-${index}`;
            }
        });
    };
    const sendOrderUpdate = () => {
        const orderedTasks = Array.from(taskList.querySelectorAll<HTMLElement>('.task_item')).map(item => {
            const text = item.querySelector<HTMLElement>('.task_text');
            return text ? text.textContent?.trim() ?? '' : '';
        });
        fetch('/reorderTasks', {
            method: 'post',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ order: orderedTasks })
        }).then(response => {
            if (!response.ok) {
                console.error('Failed to save task order');
            }
        }).catch(error => {
            console.error('Error:', error);
        });
    };
    const handleDragStart = (event: DragEvent) => {
        const target = event.currentTarget as HTMLElement;
        draggedItem = target;
        target.classList.add('dragging');
        if (event.dataTransfer) {
            event.dataTransfer.effectAllowed = 'move';
            event.dataTransfer.setData('text/plain', '');
        }
    };
    const handleDragEnd = () => {
        if (!draggedItem)
            return;
        draggedItem.classList.remove('dragging');
        draggedItem = null;
    };
    const handleDragOver = (event: DragEvent) => {
        event.preventDefault();
        const target = event.currentTarget as HTMLElement;
        target.classList.add('drag-over');
        return false;
    };
    const handleDragLeave = (event: DragEvent) => {
        const target = event.currentTarget as HTMLElement;
        target.classList.remove('drag-over');
    };
    const handleDrop = (event: DragEvent) => {
        event.preventDefault();
        const target = event.currentTarget as HTMLElement;
        target.classList.remove('drag-over');
        if (!draggedItem || target === draggedItem)
            return;
        const bounding = target.getBoundingClientRect();
        const offset = event.clientY - bounding.top;
        if (offset > bounding.height / 2) {
            target.parentElement?.insertBefore(draggedItem, target.nextSibling);
        }
        else {
            target.parentElement?.insertBefore(draggedItem, target);
        }
        updateIds();
        sendOrderUpdate();
    };
    const setupItem = (item: HTMLElement) => {
        item.addEventListener('dragstart', handleDragStart);
        item.addEventListener('dragend', handleDragEnd);
        item.addEventListener('dragover', handleDragOver);
        item.addEventListener('dragleave', handleDragLeave);
        item.addEventListener('drop', handleDrop);
        // Touch handlers for mobile drag/drop
        const handleTouchStart = (e: TouchEvent) => {
            const target = e.currentTarget as HTMLElement;
            if (!target) return;
            touchDraggingItem = target;
            // create a lightweight placeholder
            placeholder = document.createElement('li');
            placeholder.className = 'task_item placeholder';
            // match size to original so layout doesn't jump
            placeholder.style.height = `${target.offsetHeight}px`;
            placeholder.style.width = `${target.offsetWidth}px`;
            // insert placeholder and hide the dragged element
            if (target.parentElement) {
                target.parentElement.insertBefore(placeholder, target.nextSibling);
            }
            target.style.display = 'none';
            // Bind move and end to document to track finger outside element
            const onTouchMove = (ev: TouchEvent) => {
                if (!touchDraggingItem || !placeholder) return;
                // prevent scrolling while dragging
                ev.preventDefault();
                const touch = ev.touches[0];
                const el = document.elementFromPoint(touch.clientX, touch.clientY) as HTMLElement | null;
                const nearest = el ? el.closest('.task_item') as HTMLElement | null : null;
                if (nearest && nearest !== placeholder && nearest !== touchDraggingItem) {
                    const rect = nearest.getBoundingClientRect();
                    const insertAfter = touch.clientY > rect.top + rect.height / 2;
                    if (insertAfter) {
                        nearest.parentElement?.insertBefore(placeholder, nearest.nextSibling);
                    } else {
                        nearest.parentElement?.insertBefore(placeholder, nearest);
                    }
                } else if (!nearest) {
                    // if not hovering any item, append to the list end
                    (taskList as HTMLElement).appendChild(placeholder);
                }
            };
            const onTouchEnd = () => {
                // finish drag
                if (touchDraggingItem) {
                    if (placeholder && placeholder.parentElement) {
                        placeholder.parentElement.insertBefore(touchDraggingItem, placeholder);
                        placeholder.remove();
                    }
                    touchDraggingItem.style.display = '';
                    updateIds();
                    sendOrderUpdate();
                }
                // cleanup
                touchDraggingItem = null;
                placeholder = null;
                document.removeEventListener('touchmove', onTouchMove as EventListener, { passive: false } as AddEventListenerOptions);
                document.removeEventListener('touchend', onTouchEnd as EventListener);
            };
            // use non-passive so we can preventDefault in move
            document.addEventListener('touchmove', onTouchMove as EventListener, { passive: false } as AddEventListenerOptions);
            document.addEventListener('touchend', onTouchEnd as EventListener);
        };
        item.addEventListener('touchstart', handleTouchStart, { passive: true });
    };
    const taskItems = taskList.querySelectorAll<HTMLElement>('.task_item');
    taskItems.forEach(setupItem);
    const btnsDeleteTask = document.getElementsByClassName('delete-btn');
    if (btnsDeleteTask.length === 0) {
        console.log('No delete buttons found.');
        return;
    }
    for (const btn of Array.from(btnsDeleteTask) as HTMLElement[]) {
        btn.addEventListener('click', function () {
            const taskItem = btn.closest('.task_item') as HTMLElement | null;
            if (!taskItem)
                return;
            const taskId = taskItem.id;
            const taskIdIndex = parseInt(taskId.split('-')[1]);
            fetch(`/deleteTask/${taskIdIndex}`, {
                method: 'post'
            }).then(response => {
                if (response.ok) {
                    taskItem.remove();
                    updateIds();
                }
                else {
                    console.error('Failed to delete task');
                }
            }).catch(error => {
                console.error('Error:', error);
            });
        });
    }
});