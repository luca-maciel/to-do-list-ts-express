"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express = require('express');
const app = express();
const path = require('path');
const nodemon = require('nodemon');
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
app.use('/static', express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: true }));
let tasks = ["Task teste (desenvolvimento)"];
function deleteTask(element) {
    let btnsDeleteTask = document.getElementsByClassName('delete-btn');
    for (let btns of btnsDeleteTask) {
        btns.addEventListener('click', function () {
            let taskId = element.parentElement.id;
            let taskIndex = parseInt(taskId.split('-')[1]);
            tasks.splice(taskIndex, 1);
            element.parentElement.remove();
        });
    }
    // console.log(element);
    // console.log(tasks); 
}
app.get('/addTask', (req, res) => {
    res.render('new_task', { tasks: tasks });
    // o html tambem pode ser renderizado dessa forma:  
    // res.send(`
    //   <p>Olá, ${nome}!</p>
    //   <a href="/">Voltar para a página inicial</a>
    //   `);
});
app.post('/addTask', (req, res) => {
    let data = req.body;
    tasks.push(data.task);
    console.log(data);
    res.redirect('/addTask');
    // redireciona de volta para a página de adicionar tarefa após o processamento
});
app.post('/deleteTask/:id', (req, res) => {
    let taskIdIndex = parseInt(req.params.id);
    if (isNaN(taskIdIndex) || taskIdIndex < 0 || taskIdIndex >= tasks.length) {
        res.status(400).send('Invalid task ID');
        return;
    }
    tasks.splice(taskIdIndex, 1);
    res.redirect('/addTask');
});
app.listen(8081, () => {
    console.log('Server is running on port 8081');
});
