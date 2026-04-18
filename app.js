// Адрес вашего развернутого контракта
const contractAddress = "0xb07163B65Ef451F525fC9b36BDec9a4090a5c330"; 

// ABI контракта (обязательно оставьте те функции, которые есть в вашем Solidity файле)
const abi = [
    "function delegate(address to) external",
    "function giveRightToVote(address voter) external",
    "function vote(uint proposal) external",
    "function winningProposal() public view returns (uint winningProposal_)",
    "function winnerName() public view returns (bytes32 winnerName_)",
    "function proposals(uint) public view returns (bytes32 name, uint voteCount)"
];

let provider;
let signer;
let contract;

async function connect() {
    if (window.ethereum) {
        try {
            // 1. Запрос аккаунтов
            const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
            
            // 2. Инициализация провайдера (Ethers v6)
            provider = new ethers.BrowserProvider(window.ethereum);
            signer = await provider.getSigner();
            contract = new ethers.Contract(contractAddress, abi, signer);

            // 3. Обновление интерфейса
            const walletAddr = accounts[0];
            document.getElementById("wallet").innerText = `${walletAddr.substring(0, 6)}...${walletAddr.substring(38)}`;
            document.getElementById("status").innerText = "Connected to BSC Testnet";
            
            console.log("Connected:", walletAddr);
            
            // Загружаем предложения после подключения
            loadProposals();
        } catch (error) {
            console.error("User denied account access", error);
            document.getElementById("status").innerText = "Connection failed";
        }
    } else {
        alert("MetaMask не установлен! Пожалуйста, установите расширение.");
    }
}

async function loadProposals() {
    const proposalsDiv = document.getElementById("proposals");
    proposalsDiv.innerHTML = "Loading...";

    try {
        let html = "";
        // В типичном контракте Ballot обычно 3 предложения (как в вашем deploy.ts)
        for (let i = 0; i < 3; i++) {
            const prop = await contract.proposals(i);
            // Декодируем bytes32 в строку
            const name = ethers.decodeBytes32String(prop.name);
            const count = prop.voteCount.toString();

            html += `
                <div class="proposal-card">
                    <h4>${name}</h4>
                    <p>Голосов: <strong>${count}</strong></p>
                    <button class="action-btn blue" onclick="vote(${i})">Голосовать</button>
                </div>
            `;
        }
        proposalsDiv.innerHTML = html;
    } catch (err) {
        console.error(err);
        proposalsDiv.innerHTML = "Ошибка загрузки предложений.";
    }
}

async function vote(id) {
    try {
        const tx = await contract.vote(id);
        document.getElementById("status").innerText = "Транзакция отправлена...";
        await tx.wait();
        document.getElementById("status").innerText = "Голос учтен!";
        loadProposals(); // Обновляем счетчик
    } catch (err) {
        alert("Ошибка: " + (err.reason || err.message));
    }
}

async function winner() {
    try {
        const nameBytes = await contract.winnerName();
        const name = ethers.decodeBytes32String(nameBytes);
        document.getElementById("winner").innerText = name;
    } catch (err) {
        console.error(err);
    }
}

async function giveRight() {
    const addr = document.getElementById("addr").value;
    if (!ethers.isAddress(addr)) return alert("Некорректный адрес");
    try {
        const tx = await contract.giveRightToVote(addr);
        await tx.wait();
        alert("Право предоставлено!");
    } catch (err) {
        alert("Ошибка (только админ может это делать)");
    }
}

async function delegateVote() {
    const addr = document.getElementById("delegateAddr").value;
    try {
        const tx = await contract.delegate(addr);
        await tx.wait();
        alert("Голос делегирован!");
    } catch (err) {
        alert("Ошибка: " + (err.reason || err.message));
    }
}