#include "../include/Student.h"
#include <algorithm>
#include <cctype>
#include <fstream>
#include <sstream>
#include <vector>

namespace {
std::string lower(std::string value) {
    std::transform(value.begin(), value.end(), value.begin(),
                   [](unsigned char c) { return static_cast<char>(std::tolower(c)); });
    return value;
}
std::string csvEscape(const std::string& value) {
    if (value.find_first_of(",\n\r\"") == std::string::npos) return value;
    std::string out = "\"";
    for (char c : value) { if (c == '"') out += "\"\""; else out += c; }
    return out + "\"";
}
std::vector<std::string> parseCsv(const std::string& line) {
    std::vector<std::string> cells; std::string cell; bool quoted = false;
    for (size_t i = 0; i < line.size(); ++i) {
        char c = line[i];
        if (c == '"') { if (quoted && i + 1 < line.size() && line[i + 1] == '"') { cell += '"'; ++i; } else quoted = !quoted; }
        else if (c == ',' && !quoted) { cells.push_back(cell); cell.clear(); }
        else cell += c;
    }
    cells.push_back(cell); return cells;
}
std::string jsonEscape(const std::string& value) {
    std::string out;
    for (char c : value) {
        if (c == '"' || c == '\\') out += '\\';
        if (c == '\n') out += "\\n"; else if (c == '\r') out += "\\r"; else out += c;
    }
    return out;
}
}

StudentManager::StudentManager(const std::string& path) : filePath(path) { loadStudents(); }
StudentManager::~StudentManager() {
    while (head) { StudentNode* next = head->next; delete head; head = next; }
}

bool StudentManager::loadStudents() {
    std::ifstream in(filePath);
    if (!in) return false;
    std::string line;
    while (std::getline(in, line)) {
        if (line.empty()) continue;
        auto cells = parseCsv(line);
        if (cells.size() < 7) continue;
        try { addStudent(cells[0], cells[1], cells[2], cells[3], cells[4], cells[5], std::stoi(cells[6])); }
        catch (...) { continue; }
    }
    return true;
}

bool StudentManager::saveStudents() const {
    std::ofstream out(filePath, std::ios::trunc);
    if (!out) return false;
    for (StudentNode* cur = head; cur; cur = cur->next) {
        out << csvEscape(cur->id) << ',' << csvEscape(cur->name) << ','
            << csvEscape(cur->email) << ',' << csvEscape(cur->password) << ','
            << csvEscape(cur->route) << ',' << csvEscape(cur->boardingLocation) << ','
            << cur->travelDays << '\n';
    }
    return true;
}

bool StudentManager::addStudent(const std::string& id, const std::string& name,
                                 const std::string& email, const std::string& password,
                                 const std::string& route, const std::string& boardingLocation,
                                 int travelDays) {
    if (id.empty() || name.empty() || email.empty() || password.empty()) return false;
    if (getStudent(id) || getStudentByEmail(email)) return false;
    auto* node = new StudentNode{id, name, email, password, route, boardingLocation, travelDays, nullptr};
    if (!head) head = node;
    else { StudentNode* cur = head; while (cur->next) cur = cur->next; cur->next = node; }
    return true;
}

bool StudentManager::removeStudent(const std::string& id) {
    StudentNode* prev = nullptr; StudentNode* cur = head;
    while (cur) {
        if (cur->id == id) { if (prev) prev->next = cur->next; else head = cur->next; delete cur; return true; }
        prev = cur; cur = cur->next;
    }
    return false;
}

StudentNode* StudentManager::getStudent(const std::string& id) const {
    for (StudentNode* cur = head; cur; cur = cur->next) if (cur->id == id) return cur;
    return nullptr;
}
StudentNode* StudentManager::getStudentByEmail(const std::string& email) const {
    const std::string target = lower(email);
    for (StudentNode* cur = head; cur; cur = cur->next) if (lower(cur->email) == target) return cur;
    return nullptr;
}
bool StudentManager::authenticate(const std::string& login, const std::string& password) const {
    StudentNode* s = getStudent(login); if (!s) s = getStudentByEmail(login);
    return s && s->password == password;
}
bool StudentManager::incrementTravelDays(const std::string& id) {
    StudentNode* s = getStudent(id); if (!s) return false; ++s->travelDays; return saveStudents();
}
std::string StudentManager::toJson() const {
    std::ostringstream out; out << '['; bool first = true;
    for (StudentNode* s = head; s; s = s->next) {
        if (!first) out << ',';
        first = false;
        out << "{\"id\":\"" << jsonEscape(s->id) << "\",\"name\":\"" << jsonEscape(s->name)
            << "\",\"email\":\"" << jsonEscape(s->email) << "\",\"route\":\"" << jsonEscape(s->route)
            << "\",\"boardingLocation\":\"" << jsonEscape(s->boardingLocation)
            << "\",\"travelDays\":" << s->travelDays << '}';
    }
    out << ']'; return out.str();
}
