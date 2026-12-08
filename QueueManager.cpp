#pragma once
#include <string>

struct StudentNode {
    std::string id;
    std::string name;
    std::string email;
    std::string password;
    std::string route;
    std::string boardingLocation;
    int travelDays{0};
    StudentNode* next{nullptr};
};

class StudentManager {
private:
    StudentNode* head{nullptr};
    std::string filePath;

public:
    explicit StudentManager(const std::string& path = "data/students.txt");
    ~StudentManager();

    bool loadStudents();
    bool saveStudents() const;
    bool addStudent(const std::string& id, const std::string& name,
                    const std::string& email, const std::string& password,
                    const std::string& route, const std::string& boardingLocation,
                    int travelDays = 0);
    bool removeStudent(const std::string& id);
    StudentNode* getStudent(const std::string& id) const;
    StudentNode* getStudentByEmail(const std::string& email) const;
    bool authenticate(const std::string& login, const std::string& password) const;
    bool incrementTravelDays(const std::string& id);
    std::string toJson() const;
};
