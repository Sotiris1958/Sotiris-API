from flask import Flask, render_template, request
from flask_sqlalchemy import SQLAlchemy
from flask_restful import Resource, Api, reqparse, fields, marshal, marshal_with, abort
#from flask_cors import CORS
from waitress import serve

# -----------------------------------------
# APP + DB SETUP
# -----------------------------------------
app = Flask(__name__)

# Serve your front-end
@app.route('/')
@app.route('/index')
def index():
    return render_template('index.html')

app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///database.db'
#app.config['CORS_HEADERS'] = 'Content-Type'

db = SQLAlchemy(app)
api = Api(app)
#CORS(app)


# -----------------------------------------
# DATABASE MODEL
# -----------------------------------------
class UserModel(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(80), unique=True, nullable=False)
    email = db.Column(db.String(80), unique=True, nullable=False)


# -----------------------------------------
# REQUEST PARSER
# -----------------------------------------
user_args = reqparse.RequestParser()
user_args.add_argument("name", type=str, required=True, location='json')
user_args.add_argument("email", type=str, required=True, location='json')


# -----------------------------------------
# MARSHAL FIELDS
# -----------------------------------------
userFields = {
    "id": fields.Integer,
    "name": fields.String,
    "email": fields.String
}


# -----------------------------------------
# RESOURCES
# -----------------------------------------
class Users(Resource):

    def get(self):
        """Supports pagination: ?page=N&size=N"""
        page = request.args.get('page', type=int)
        size = request.args.get('size', type=int)

        # No pagination → return all
        if not page or not size:
            users = UserModel.query.all()
            return marshal(users, userFields)

        # With pagination
        query = UserModel.query
        total = query.count()
        items = query.offset((page - 1) * size).limit(size).all()

        return {
            "items": marshal(items, userFields),
            "total": total
        }

    @marshal_with(userFields)
    def post(self):
        args = user_args.parse_args()
        user = UserModel(name=args["name"], email=args["email"])
        db.session.add(user)
        db.session.commit()
        return user, 201


class User(Resource):

    @marshal_with(userFields)
    def get(self, id):
        user = UserModel.query.get(id)
        if not user:
            abort(404)
        return user

    @marshal_with(userFields)
    def put(self, id):
        args = user_args.parse_args()
        user = UserModel.query.get(id)
        if not user:
            abort(404)

        user.name = args["name"]
        user.email = args["email"]
        db.session.commit()
        return user

    def delete(self, id):
        user = UserModel.query.get(id)
        if not user:
            abort(404)

        db.session.delete(user)
        db.session.commit()

        return {"message": "deleted"}, 200


# -----------------------------------------
# ROUTES
# -----------------------------------------
api.add_resource(Users, "/api/users", "/api/users/")
api.add_resource(User, "/api/users/<int:id>", "/api/users/<int:id>/")


# -----------------------------------------
# MAIN
# -----------------------------------------
if __name__ == "__main__":
    with app.app_context():
        db.create_all()

    print("Serving on http://localhost:5000 ...")
    serve(app, host="0.0.0.0", port=5000)
